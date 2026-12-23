import { ListResponseDto, NotificationDto, NotificationFilterParams } from '@cms/types';

export interface UserRegisteredNotice {
  userId: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
}

export interface ContactMessageNotice {
  messageId: number;
  name: string;
  email: string;
  subject: string;
}

export interface SubscriberNotice {
  subscriberId: number;
  email: string;
}

/** A page or post that just went live. `kind` decides the wording and the admin link. */
export interface ContentPublishedNotice {
  kind: 'page' | 'post';
  id: number;
  title: string;
  slug: string;
  /** Who published it; they are not notified about their own action. */
  actorUserId?: string | undefined;
}

/** An open booking that eligible drivers may claim - what their "new request" notice says. */
export interface RideRequestedNotice {
  bookingId: number;
  bookingNumber: string;
  vehicleTypeId: number;
  vehicleTypeName: string;
  pickupAddress: string | null;
  pickupAt: Date | string;
}

/** A booking that was just raised. */
export interface BookingCreatedNotice {
  bookingId: number;
  bookingNumber: string;
  customerName: string;
  pickupAt: Date | string;
  /** Who raised it; they are not notified about their own action. */
  actorUserId?: string | undefined;
}

export interface BookingAssignedNotice {
  bookingId: number;
  bookingNumber: string;
  driverName: string;
  registrationNumber: string;
  actorUserId?: string | undefined;
}

export interface BookingCancelledNotice {
  bookingId: number;
  bookingNumber: string;
  reason: string;
  actorUserId?: string | undefined;
}

export interface BookingCompletedNotice {
  bookingId: number;
  bookingNumber: string;
  totalFare: number;
  balanceDue: number;
  actorUserId?: string | undefined;
}

/**
 * A ride moving along, told to the people it concerns.
 *
 * `customerUserId` is the rider's account where the booking has one - a phone booking
 * taken by the back office does not - and `driverUserId` is the driver's. Either may be
 * null, and a notice with neither still reaches the admins.
 */
/** A fleet car that has dropped its one-way customer and is driving back empty. */
export interface FleetReturningEmptyNotice {
  bookingId: number;
  reference: string;
  registrationNumber: string;
  driverName: string;
  customerName: string;
  /** Where the customer got out, which is where the car is now. */
  emptyAt: string;
  droppedAt: Date;
}

export interface RideEventNotice {
  bookingId: number;
  bookingNumber: string;
  /** Which step this is; decides the wording and the icon. */
  event: 'ACCEPTED' | 'ARRIVED' | 'STARTED' | 'COMPLETED' | 'CANCELLED';
  customerUserId?: string | null;
  driverUserId?: string | null;
  driverName?: string | null;
  registrationNumber?: string | null;
  /** Set on cancellation. */
  reason?: string | null;
  totalFare?: number;
  /** Who acted; they are not notified about their own action. */
  actorUserId?: string | undefined;
  /** Whether the admins hear about it too. */
  notifyAdmins?: boolean;
}

export interface DriverVerifiedNotice {
  driverId: number;
  driverName: string;
  approved: boolean;
  notes?: string | null;
  /** The driver's own account, when they hold one. */
  recipientUserId?: string | null;
  actorUserId?: string | undefined;
}

export interface PaymentCollectedNotice {
  bookingId: number;
  bookingNumber: string;
  amount: number;
  customerUserId?: string | null;
  actorUserId?: string | undefined;
}

export interface ReviewSubmittedNotice {
  bookingId: number;
  bookingNumber: string;
  driverId: number;
  driverUserId?: string | null;
  rating: number;
  comment?: string | null;
  actorUserId?: string | undefined;
}

export interface INotificationService {
  getAll(recipientId: string, filters?: NotificationFilterParams): Promise<ListResponseDto<NotificationDto>>;
  getUnreadCount(recipientId: string): Promise<number>;
  markRead(recipientId: string, ids?: number[]): Promise<number>;
  delete(id: number, recipientId: string): Promise<NotificationDto>;

  notifyUserRegistered(notice: UserRegisteredNotice): Promise<void>;
  notifyContactMessageReceived(notice: ContactMessageNotice): Promise<void>;
  notifySubscriberAdded(notice: SubscriberNotice): Promise<void>;
  notifyContentPublished(notice: ContentPublishedNotice): Promise<void>;

  notifyBookingCreated(notice: BookingCreatedNotice): Promise<void>;
  notifyDriversOfRideRequest(notice: RideRequestedNotice): Promise<void>;
  notifyBookingAssigned(notice: BookingAssignedNotice): Promise<void>;
  notifyBookingCancelled(notice: BookingCancelledNotice): Promise<void>;
  notifyBookingCompleted(notice: BookingCompletedNotice): Promise<void>;

  /** One step of a ride, told to the rider, the driver and - optionally - the admins. */
  notifyRideEvent(notice: RideEventNotice): Promise<void>;
  /** A one-way fleet car is driving home empty: the office may be able to sell that leg. */
  notifyFleetReturningEmpty(notice: FleetReturningEmptyNotice): Promise<void>;
  notifyDriverVerified(notice: DriverVerifiedNotice): Promise<void>;
  notifyPaymentCollected(notice: PaymentCollectedNotice): Promise<void>;
  notifyReviewSubmitted(notice: ReviewSubmittedNotice): Promise<void>;
}
