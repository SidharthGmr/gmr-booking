import { ListResponseDto, NotificationDto, NotificationFilterParams, NotificationTypeEnum, CreateNotificationModel } from '@cms/types';
import { Role } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";

import NotFoundError from "../exceptions/not-found-error";

import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import logger from "../utils/logger";
import { notifyAdminOfRegistration } from "../utils/email/registration-notification";
import realtime from "../realtime/realtime.gateway";
import {
  FleetReturningEmptyNotice,
  BookingAssignedNotice,
  BookingCancelledNotice,
  BookingCompletedNotice,
  BookingCreatedNotice,
  ContactMessageNotice,
  ContentPublishedNotice,
  DriverVerifiedNotice,
  INotificationService,
  PaymentCollectedNotice,
  ReviewSubmittedNotice,
  RideEventNotice,
  RideRequestedNotice,
  SubscriberNotice,
  UserRegisteredNotice,
} from "./interfaces/Inotification.service";

/** Dates in a notification line are for a person to read at a glance, not to parse. */
const formatPickup = (value: Date | string): string =>
  new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * In-app notifications. Every row belongs to exactly one recipient, so "tell the admins"
 * writes one row per admin and read state stays per person.
 *
 * The emit helpers never throw: they are called after a signup, a form submission or a
 * publish has already been committed, and a failed notification must not undo or slow down
 * the thing it reports.
 */
@injectable()
export class NotificationService implements INotificationService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async getAll(recipientId: string, filters?: NotificationFilterParams): Promise<ListResponseDto<NotificationDto>> {
    return this.unitOfWork.Notification.findAll(recipientId, filters);
  }

  async getUnreadCount(recipientId: string): Promise<number> {
    return this.unitOfWork.Notification.countUnread(recipientId);
  }

  async markRead(recipientId: string, ids?: number[]): Promise<number> {
    return this.unitOfWork.Notification.markRead(recipientId, ids);
  }

  async delete(id: number, recipientId: string): Promise<NotificationDto> {
    const deleted = await this.unitOfWork.Notification.delete(id, recipientId);
    if (!deleted) throw new NotFoundError("Notification not found");
    return deleted;
  }

  // Admins are looked up per emit rather than cached: the site gains and loses admins, and a
  // stale list would quietly stop notifying somebody. SUPER_ADMIN is included because on a
  // single-site install that is often the only account with full access.
  private async adminIds(): Promise<string[]> {
    const [admins, superAdmins] = await Promise.all([
      this.unitOfWork.User.findAll({ role: Role.ADMIN, showAllRecords: true }),
      this.unitOfWork.User.findAll({ role: Role.SUPER_ADMIN, showAllRecords: true }),
    ]);

    const ids = [...(admins.data ?? []), ...(superAdmins.data ?? [])]
      .map((admin) => admin.userId)
      .filter((userId): userId is string => !!userId);

    return [...new Set(ids)];
  }

  /**
   * Everyone who runs the rental fleet: the admins plus every FLEET_OWNER account. Fleet
   * events go here instead of adminIds() so an agency owner hears about their own cars
   * without being copied on the rest of the back office.
   */
  private async fleetIds(): Promise<string[]> {
    const [admins, owners] = await Promise.all([
      this.adminIds(),
      this.unitOfWork.User.findAll({ role: Role.FLEET_OWNER, showAllRecords: true }),
    ]);

    const ownerIds = (owners.data ?? []).map((owner) => owner.userId).filter((userId): userId is string => !!userId);
    return [...new Set([...admins, ...ownerIds])];
  }

  /**
   * One admin address, for email notifications when ADMIN_NOTIFY_EMAIL is unset. Separate from
   * adminIds() because that returns ids for in-app rows and this needs a mailbox.
   */
  private async adminEmail(): Promise<string | undefined> {
    const [admins, superAdmins] = await Promise.all([
      this.unitOfWork.User.findAll({ role: Role.ADMIN, showAllRecords: true }),
      this.unitOfWork.User.findAll({ role: Role.SUPER_ADMIN, showAllRecords: true }),
    ]);

    return [...(superAdmins.data ?? []), ...(admins.data ?? [])].map((admin) => admin.email).find((email): email is string => !!email);
  }

  private async write(notifications: CreateNotificationModel[], context: Record<string, unknown>): Promise<void> {
    try {
      const written = await this.unitOfWork.Notification.createMany(notifications);
      if (written === 0) return;

      // The row is persisted first and pushed second, always in that order: a browser that
      // was offline for the push still finds the notification waiting when it next loads the
      // bell, and one that is connected gets it without waiting for the poll. The push is
      // deliberately a copy of what was written rather than a re-read - it only has to carry
      // a toast and tell the client which query is now stale.
      const createdAt = new Date().toISOString();
      for (const row of notifications) {
        realtime.notification([row.recipientId], {
          type: row.type,
          title: row.title,
          message: row.message,
          link: row.link ?? null,
          metadata: row.metadata ?? null,
          createdAt,
        });
      }
    } catch (error) {
      logger.error('notification write failed', { ...context, error: (error as Error)?.message });
    }
  }

  async notifyUserRegistered(notice: UserRegisteredNotice): Promise<void> {
    try {
      const recipients = (await this.adminIds()).filter((id) => id !== notice.userId);
      if (recipients.length === 0) return;

      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.UserRegistered,
          title: 'New user registered',
          message: `${notice.name} (${notice.email}) joined as ${notice.role.toLowerCase()}.`,
          link: '/admin/users/',
          metadata: { userId: notice.userId },
        })),
        { event: 'user-registered', userId: notice.userId }
      );

      // The bell only reaches an admin who is already signed in; the email reaches one who is
      // not looking. Fired after the rows commit, never awaited - the signup already stands.
      void this.adminEmail().then((fallback) => notifyAdminOfRegistration(notice, fallback));
    } catch (error) {
      logger.error('user registered notification failed', { userId: notice.userId, error: (error as Error)?.message });
    }
  }

  async notifyContactMessageReceived(notice: ContactMessageNotice): Promise<void> {
    try {
      const recipients = await this.adminIds();
      if (recipients.length === 0) return;

      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.ContactMessageReceived,
          title: 'New contact message',
          message: `${notice.name} (${notice.email}) wrote: ${notice.subject}`,
          link: '/admin/contact-messages/',
          metadata: { messageId: notice.messageId },
        })),
        { event: 'contact-message-received', messageId: notice.messageId }
      );
    } catch (error) {
      logger.error('contact message notification failed', { messageId: notice.messageId, error: (error as Error)?.message });
    }
  }

  async notifySubscriberAdded(notice: SubscriberNotice): Promise<void> {
    try {
      const recipients = await this.adminIds();
      if (recipients.length === 0) return;

      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.SubscriberAdded,
          title: 'New newsletter subscriber',
          message: `${notice.email} subscribed to the newsletter.`,
          link: '/admin/subscribers/',
          metadata: { subscriberId: notice.subscriberId },
        })),
        { event: 'subscriber-added', subscriberId: notice.subscriberId }
      );
    } catch (error) {
      logger.error('subscriber notification failed', { subscriberId: notice.subscriberId, error: (error as Error)?.message });
    }
  }

  async notifyContentPublished(notice: ContentPublishedNotice): Promise<void> {
    try {
      // Whoever hit publish already knows; everyone else with admin access does not.
      const recipients = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      if (recipients.length === 0) return;

      const isPage = notice.kind === 'page';
      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: isPage ? NotificationTypeEnum.PagePublished : NotificationTypeEnum.PostPublished,
          title: isPage ? 'Page published' : 'Post published',
          message: `"${notice.title}" is now live at /${notice.slug}.`,
          link: isPage ? '/admin/pages/' : '/admin/posts/',
          metadata: { [isPage ? 'pageId' : 'postId']: notice.id, slug: notice.slug },
        })),
        { event: `${notice.kind}-published`, id: notice.id }
      );
    } catch (error) {
      logger.error('content published notification failed', { kind: notice.kind, id: notice.id, error: (error as Error)?.message });
    }
  }

  async notifyBookingCreated(notice: BookingCreatedNotice): Promise<void> {
    try {
      // Whoever raised the booking already knows; every other admin does not.
      const recipients = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      if (recipients.length === 0) return;

      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.BookingCreated,
          title: 'New booking',
          message: `${notice.bookingNumber} for ${notice.customerName}, pickup ${formatPickup(notice.pickupAt)}.`,
          link: `/admin/bookings/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
        })),
        { event: 'booking-created', bookingId: notice.bookingId }
      );
    } catch (error) {
      logger.error('booking created notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  /**
   * A new open request, told to the drivers who could actually take it: approved, marked
   * AVAILABLE, active cab of the booked class - the repository applies the same bar
   * acceptRide does. Their dashboard already polls the open-request feed; this puts the
   * same fact on the bell, so a driver parked on another screen still hears about it.
   */
  async notifyDriversOfRideRequest(notice: RideRequestedNotice): Promise<void> {
    try {
      const recipients = await this.unitOfWork.Driver.findNotifiableUserIds(notice.vehicleTypeId);
      if (recipients.length === 0) return;

      const pickup = notice.pickupAddress ? ` from ${notice.pickupAddress}` : '';
      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.BookingCreated,
          title: 'New ride request',
          message: `${notice.vehicleTypeName}${pickup}, pickup ${formatPickup(notice.pickupAt)}. First to accept drives.`,
          link: '/driver/',
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber, audience: 'driver' },
        })),
        { event: 'ride-requested', bookingId: notice.bookingId }
      );

      // The same drivers, told again on a channel their dashboard understands. The bell
      // notice is for a driver looking elsewhere; this one lets the request feed redraw
      // the instant the booking is raised instead of on its next 15-second poll.
      realtime.rideRequested(recipients, {
        bookingId: notice.bookingId,
        bookingNumber: notice.bookingNumber,
        vehicleTypeId: notice.vehicleTypeId,
        vehicleTypeName: notice.vehicleTypeName,
        pickupAddress: notice.pickupAddress,
        pickupAt: new Date(notice.pickupAt).toISOString(),
      });
    } catch (error) {
      logger.error('ride request notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  async notifyBookingAssigned(notice: BookingAssignedNotice): Promise<void> {
    try {
      const recipients = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      if (recipients.length === 0) return;

      const cab = notice.registrationNumber ? ` (${notice.registrationNumber})` : '';
      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.BookingAssigned,
          title: 'Booking assigned',
          message: `${notice.bookingNumber} went to ${notice.driverName}${cab}.`,
          link: `/admin/bookings/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
        })),
        { event: 'booking-assigned', bookingId: notice.bookingId }
      );
    } catch (error) {
      logger.error('booking assigned notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  async notifyBookingCancelled(notice: BookingCancelledNotice): Promise<void> {
    try {
      const recipients = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      if (recipients.length === 0) return;

      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.BookingCancelled,
          title: 'Booking cancelled',
          message: `${notice.bookingNumber} was cancelled: ${notice.reason}`,
          link: `/admin/bookings/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
        })),
        { event: 'booking-cancelled', bookingId: notice.bookingId }
      );
    } catch (error) {
      logger.error('booking cancelled notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  async notifyBookingCompleted(notice: BookingCompletedNotice): Promise<void> {
    try {
      const recipients = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      if (recipients.length === 0) return;

      // An outstanding balance is the part somebody has to act on, so it leads the line.
      const money = notice.balanceDue > 0 ? `₹${notice.balanceDue} still due of ₹${notice.totalFare}` : `₹${notice.totalFare} settled`;
      await this.write(
        recipients.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.BookingCompleted,
          title: 'Trip completed',
          message: `${notice.bookingNumber} is done - ${money}.`,
          link: `/admin/bookings/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber, balanceDue: notice.balanceDue },
        })),
        { event: 'booking-completed', bookingId: notice.bookingId }
      );
    } catch (error) {
      logger.error('booking completed notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  /* ---------------------------------------------------------------- ride lifecycle */

  /**
   * The office hears that a one-way car is driving home empty.
   *
   * The office and the fleet owners: there is no customer left on this trip, and the fleet driver has no
   * account to be notified in. The alert carries the drop location because that is what
   * decides whether there is a return customer worth calling.
   */
  async notifyFleetReturningEmpty(notice: FleetReturningEmptyNotice): Promise<void> {
    try {
      const admins = await this.fleetIds();
      if (admins.length === 0) return;

      const rows: CreateNotificationModel[] = admins.map((recipientId) => ({
        recipientId,
        type: NotificationTypeEnum.FleetReturningEmpty,
        title: 'Car returning empty',
        message: `${notice.registrationNumber} (${notice.driverName}) dropped ${notice.customerName} at ${notice.emptyAt} and is driving back empty.`,
        link: '/admin/fleet/bookings',
        metadata: { bookingId: notice.bookingId, reference: notice.reference, registrationNumber: notice.registrationNumber },
      }));

      await this.write(rows, { event: 'fleet-returning-empty', bookingId: notice.bookingId });
    } catch (error) {
      logger.error('returning-empty notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  async notifyRideEvent(notice: RideEventNotice): Promise<void> {
    try {
      const driver = notice.driverName ?? 'Your driver';
      const cab = notice.registrationNumber ? ` (${notice.registrationNumber})` : '';

      // The wording differs by audience on purpose: a rider wants to know their car is
      // outside; the office wants to know which booking moved.
      const copy: Record<RideEventNotice['event'], { type: NotificationTypeEnum; title: string; rider: string; office: string }> = {
        ACCEPTED: {
          type: NotificationTypeEnum.BookingAccepted,
          title: 'Driver on the way',
          rider: `${driver}${cab} accepted your ride ${notice.bookingNumber}.`,
          office: `${notice.bookingNumber} was accepted by ${driver}${cab}.`,
        },
        ARRIVED: {
          type: NotificationTypeEnum.BookingArrived,
          title: 'Your cab is here',
          rider: `${driver}${cab} has arrived at your pickup point.`,
          office: `${notice.bookingNumber}: driver reported arrival.`,
        },
        STARTED: {
          type: NotificationTypeEnum.BookingStarted,
          title: 'Ride started',
          rider: `You are on your way. Ride ${notice.bookingNumber}.`,
          office: `${notice.bookingNumber} is under way.`,
        },
        COMPLETED: {
          type: NotificationTypeEnum.BookingCompleted,
          title: 'Ride completed',
          rider: `Ride ${notice.bookingNumber} is complete. Fare ₹${notice.totalFare ?? 0}. Rate your driver when you have a moment.`,
          office: `${notice.bookingNumber} completed - ₹${notice.totalFare ?? 0}.`,
        },
        CANCELLED: {
          type: NotificationTypeEnum.BookingCancelled,
          title: 'Ride cancelled',
          rider: `Ride ${notice.bookingNumber} was cancelled.${notice.reason ? ` ${notice.reason}` : ''}`,
          office: `${notice.bookingNumber} was cancelled.${notice.reason ? ` ${notice.reason}` : ''}`,
        },
      };

      const wording = copy[notice.event];
      const rows: CreateNotificationModel[] = [];

      if (notice.customerUserId && notice.customerUserId !== notice.actorUserId) {
        rows.push({
          recipientId: notice.customerUserId,
          type: wording.type,
          title: wording.title,
          message: wording.rider,
          link: `/customer/rides/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
        });
      }

      if (notice.driverUserId && notice.driverUserId !== notice.actorUserId) {
        rows.push({
          recipientId: notice.driverUserId,
          type: wording.type,
          title: wording.title,
          message: wording.office,
          link: `/driver/rides/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
        });
      }

      if (notice.notifyAdmins !== false) {
        const admins = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
        for (const recipientId of admins) {
          rows.push({
            recipientId,
            type: wording.type,
            title: wording.title,
            message: wording.office,
            link: `/admin/bookings/${notice.bookingId}`,
            metadata: { bookingId: notice.bookingId, bookingNumber: notice.bookingNumber },
          });
        }
      }

      if (rows.length === 0) return;
      await this.write(rows, { event: `ride-${notice.event.toLowerCase()}`, bookingId: notice.bookingId });

      // Everyone the rows went to hears the lifecycle event itself, so the rider's tracking
      // screen flips to "driver on the way" the moment a driver accepts, rather than at the
      // next poll. The payload carries no booking record: the screen refetches it, which
      // keeps what is on screen in step with what the API would answer.
      realtime.rideUpdated(
        rows.map((row) => row.recipientId),
        {
          bookingId: notice.bookingId,
          bookingNumber: notice.bookingNumber,
          event: notice.event,
          driverName: notice.driverName ?? null,
          registrationNumber: notice.registrationNumber ?? null,
          totalFare: notice.totalFare ?? null,
          reason: notice.reason ?? null,
        }
      );
    } catch (error) {
      logger.error('ride event notification failed', { bookingId: notice.bookingId, event: notice.event, error: (error as Error)?.message });
    }
  }

  async notifyDriverVerified(notice: DriverVerifiedNotice): Promise<void> {
    try {
      const rows: CreateNotificationModel[] = [];

      if (notice.recipientUserId) {
        rows.push({
          recipientId: notice.recipientUserId,
          type: NotificationTypeEnum.DriverVerified,
          title: notice.approved ? 'You are verified' : 'Verification not approved',
          message: notice.approved
            ? 'Your licence has been verified. Go online to start taking rides.'
            : `Your verification was not approved.${notice.notes ? ` ${notice.notes}` : ''}`,
          link: '/driver/profile',
          metadata: { driverId: notice.driverId },
        });
      }

      const admins = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      for (const recipientId of admins) {
        rows.push({
          recipientId,
          type: NotificationTypeEnum.DriverVerified,
          title: notice.approved ? 'Driver verified' : 'Driver rejected',
          message: `${notice.driverName} was ${notice.approved ? 'approved' : 'rejected'}.`,
          link: '/admin/drivers/',
          metadata: { driverId: notice.driverId },
        });
      }

      if (rows.length === 0) return;
      await this.write(rows, { event: 'driver-verified', driverId: notice.driverId });
    } catch (error) {
      logger.error('driver verified notification failed', { driverId: notice.driverId, error: (error as Error)?.message });
    }
  }

  async notifyPaymentCollected(notice: PaymentCollectedNotice): Promise<void> {
    try {
      const rows: CreateNotificationModel[] = [];

      if (notice.customerUserId && notice.customerUserId !== notice.actorUserId) {
        rows.push({
          recipientId: notice.customerUserId,
          type: NotificationTypeEnum.PaymentCollected,
          title: 'Payment received',
          message: `₹${notice.amount} received for ride ${notice.bookingNumber}. Thank you.`,
          link: `/customer/rides/${notice.bookingId}`,
          metadata: { bookingId: notice.bookingId, amount: notice.amount },
        });
      }

      const admins = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
      for (const recipientId of admins) {
        rows.push({
          recipientId,
          type: NotificationTypeEnum.PaymentCollected,
          title: 'Cash collected',
          message: `₹${notice.amount} collected for ${notice.bookingNumber}.`,
          link: '/admin/payments/',
          metadata: { bookingId: notice.bookingId, amount: notice.amount },
        });
      }

      if (rows.length === 0) return;
      await this.write(rows, { event: 'payment-collected', bookingId: notice.bookingId });
    } catch (error) {
      logger.error('payment collected notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }

  async notifyReviewSubmitted(notice: ReviewSubmittedNotice): Promise<void> {
    try {
      const rows: CreateNotificationModel[] = [];
      const stars = `${notice.rating} star${notice.rating === 1 ? '' : 's'}`;

      if (notice.driverUserId) {
        rows.push({
          recipientId: notice.driverUserId,
          type: NotificationTypeEnum.ReviewSubmitted,
          title: 'New rating',
          message: `You were rated ${stars} for ride ${notice.bookingNumber}.${notice.comment ? ` "${notice.comment}"` : ''}`,
          link: '/driver/reviews',
          metadata: { bookingId: notice.bookingId, rating: notice.rating },
        });
      }

      // Only poor ratings reach the admins: a stream of fives is noise, a two is something
      // somebody should look at.
      if (notice.rating <= 2) {
        const admins = (await this.adminIds()).filter((id) => id !== notice.actorUserId);
        for (const recipientId of admins) {
          rows.push({
            recipientId,
            type: NotificationTypeEnum.ReviewSubmitted,
            title: 'Low rating',
            message: `${notice.bookingNumber} was rated ${stars}.${notice.comment ? ` "${notice.comment}"` : ''}`,
            link: '/admin/reviews/',
            metadata: { bookingId: notice.bookingId, driverId: notice.driverId, rating: notice.rating },
          });
        }
      }

      if (rows.length === 0) return;
      await this.write(rows, { event: 'review-submitted', bookingId: notice.bookingId });
    } catch (error) {
      logger.error('review submitted notification failed', { bookingId: notice.bookingId, error: (error as Error)?.message });
    }
  }
}
