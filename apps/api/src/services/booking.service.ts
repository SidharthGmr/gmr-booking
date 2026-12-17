import {
  ACTIVE_BOOKING_STATUSES,
  AssignBookingModel,
  CancelBookingModel,
  CreateRideBookingModel,
  CUSTOMER_CANCELLABLE_STATUSES,
  DRIVER_STATUS_TRANSITIONS,
  FareEstimateDto,
  FareEstimateModel,
  RideRequestDto,
  UpdateRideStatusModel,
  ASSIGNABLE_DRIVER_STATUSES,
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_TRANSITIONS,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingSourceEnum,
  BookingStatus as BookingStatusType,
  BookingStatusEnum,
  BookingPassengerModel,
  BookingSummaryDto,
  CreateBookingModel,
  FareQuoteDto,
  FareQuoteModel,
  ListResponseDto,
  PaymentModeEnum,
  PaymentStatus as PaymentStatusType,
  PaymentStatusEnum,
  TripTypeEnum,
  UpdateBookingModel,
  UpdateBookingStatusModel,
  VehicleStatusEnum,
  VehicleTypeDto,
} from "@cms/types";
import { BookingSource, BookingStatus, PaymentMode, PaymentStatus, Prisma, TripType } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import ConflictError from "../exceptions/conflict-error";
import NotFoundError from "../exceptions/not-found-error";
import { bookingSelect, toBookingDto } from "../repository/booking.repository";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { toMoney } from "../utils/decimal.util";
import { estimateTripDistance } from "../utils/geo.util";
import ForbiddenError from "../exceptions/forbidden-error";
import { IBookingService } from "./interfaces/Ibooking.service";
import { IDriverService } from "./interfaces/Idriver.service";
import { IFareService } from "./interfaces/Ifare.service";
import { INotificationService } from "./interfaces/Inotification.service";

/** Night surcharge window: a pickup at or after 23:00, or before 05:00, counts as a night run. */
const NIGHT_STARTS_AT_HOUR = 23;
const NIGHT_ENDS_AT_HOUR = 5;

/** How long a trip is assumed to occupy a driver when no estimate was given. */
const DEFAULT_TRIP_MINUTES = 60;

/** Extra padding either side of a trip, so a cab is not booked for two trips back to back. */
const TURNAROUND_MINUTES = 30;

const toDate = (value: Date | string | null | undefined): Date | null => {
  if (value == null) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

const requireDate = (value: Date | string, label: string): Date => {
  const date = toDate(value);
  if (!date) throw new ClientError(`${label} is not a valid date and time`);
  return date;
};

const isNightPickup = (pickupAt: Date): boolean => {
  const hour = pickupAt.getHours();
  return hour >= NIGHT_STARTS_AT_HOUR || hour < NIGHT_ENDS_AT_HOUR;
};

/** Rows as Prisma wants them, with the form's optional fields defaulted. */
const toPassengerRows = (passengers: BookingPassengerModel[]) =>
  passengers.map((passenger, index) => ({
    fullName: passenger.fullName,
    phone: passenger.phone ?? null,
    adultCount: passenger.adultCount ?? 1,
    childCount: passenger.childCount ?? 0,
    infantCount: passenger.infantCount ?? 0,
    seatsRequired: passenger.seatsRequired ?? (passenger.adultCount ?? 1) + (passenger.childCount ?? 0),
    notes: passenger.notes ?? null,
    // Exactly one primary: whoever was marked, else the first row, so the driver always has
    // a name to ask for.
    isPrimary: passenger.isPrimary ?? false,
    ...(index === 0 && !passengers.some((p) => p.isPrimary) && { isPrimary: true }),
  }));

/** Heads on the trip, counting infants - they travel even if they take no seat. */
const headCount = (passengers: BookingPassengerModel[]): number =>
  passengers.reduce((total, p) => total + (p.adultCount ?? 1) + (p.childCount ?? 0) + (p.infantCount ?? 0), 0);

/**
 * How long a website ride request stays open for drivers before it is called off.
 *
 * Fifteen minutes is long past the point a rider is still watching the spinner. The sweep
 * runs lazily on the hot read paths rather than on a timer, so it needs no scheduler and
 * works the same on serverless.
 */
const REQUEST_TTL_MINUTES = 15;

@injectable()
export class BookingService implements IBookingService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
    @inject(TYPES.IFareService) private fareService: IFareService,
    @inject(TYPES.IDriverService) private driverService: IDriverService,
  ) { }

  async create(model: CreateBookingModel, actorUserId: string): Promise<BookingDto> {
    const pickupAt = requireDate(model.pickupAt, 'Pickup time');
    const returnAt = toDate(model.returnAt);

    const vehicleType = await this.unitOfWork.VehicleType.findById(model.vehicleTypeId);
    if (!vehicleType) throw new ClientError(`Unknown cab class: ${model.vehicleTypeId}`);

    // A cab and driver may be chosen up front, in which case they are validated and the
    // booking is born ASSIGNED rather than PENDING.
    const assignment = await this.resolveAssignment(model.driverId ?? null, model.vehicleId ?? null, pickupAt, returnAt, model.estimatedDurationMinutes ?? null);

    const fare = this.computeFare(model, vehicleType, pickupAt);
    const status = (model.status ?? (assignment.isComplete ? BookingStatusEnum.Assigned : BookingStatusEnum.Pending)) as BookingStatus;

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const bookingNumber = await this.nextBookingNumber(transactionClient);

      const row = await transactionClient.booking.create({
        data: {
          bookingNumber,
          tripType: (model.tripType ?? TripTypeEnum.OneWay) as TripType,
          status,
          source: (model.source ?? BookingSourceEnum.Admin) as BookingSource,

          customerName: model.customerName,
          customerPhone: model.customerPhone,
          customerEmail: model.customerEmail ?? null,
          customerId: model.customerId ?? null,

          pickupAddress: model.pickupAddress,
          pickupLandmark: model.pickupLandmark ?? null,
          pickupLatitude: model.pickupLatitude ?? null,
          pickupLongitude: model.pickupLongitude ?? null,
          dropAddress: model.dropAddress ?? null,
          dropLandmark: model.dropLandmark ?? null,
          dropLatitude: model.dropLatitude ?? null,
          dropLongitude: model.dropLongitude ?? null,

          pickupAt,
          returnAt,
          durationHours: model.durationHours ?? null,
          estimatedDistanceKm: model.estimatedDistanceKm ?? null,
          estimatedDurationMinutes: model.estimatedDurationMinutes ?? null,
          actualDistanceKm: model.actualDistanceKm ?? null,

          // The passenger rows are the source of truth when they are sent; the column is a
          // derived total so the list and the capacity check need not load them.
          passengerCount: model.passengers?.length ? headCount(model.passengers) : (model.passengerCount ?? 1),
          luggageCount: model.luggageCount ?? 0,
          flightNumber: model.flightNumber ?? null,
          ...(model.passengers?.length && { passengers: { create: toPassengerRows(model.passengers) } }),

          vehicleTypeId: model.vehicleTypeId,
          vehicleId: model.vehicleId ?? null,
          driverId: model.driverId ?? null,

          ...fare,
          paymentMode: (model.paymentMode ?? PaymentModeEnum.Cash) as PaymentMode,
          paymentStatus: this.paymentStatusFor(model.paymentStatus, fare.totalFare, fare.advancePaid),

          specialInstructions: model.specialInstructions ?? null,
          internalNotes: model.internalNotes ?? null,

          ...(status === BookingStatus.ASSIGNED && { assignedAt: new Date() }),
          createdById: actorUserId,

          // The opening entry of the audit trail, written with the booking itself so a
          // booking can never exist without a history.
          statusHistory: {
            create: { fromStatus: null, toStatus: status, note: 'Booking created', changedById: actorUserId },
          },
        },
        select: bookingSelect,
      });

      return toBookingDto(row);
    });

    void this.notificationService.notifyBookingCreated({
      bookingId: created.id,
      bookingNumber: created.bookingNumber,
      customerName: created.customerName,
      pickupAt: created.pickupAt,
      actorUserId,
    });

    // Only an unassigned, still-pending booking is up for drivers to claim; a counter
    // booking the desk assigned at creation is already somebody's.
    if (status === BookingStatus.PENDING && !model.driverId) {
      void this.notificationService.notifyDriversOfRideRequest({
        bookingId: created.id,
        bookingNumber: created.bookingNumber,
        vehicleTypeId: model.vehicleTypeId,
        vehicleTypeName: vehicleType.name,
        pickupAddress: created.pickupAddress ?? null,
        pickupAt: created.pickupAt,
      });
    }

    return created;
  }

  async getAll(filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>> {
    return this.unitOfWork.Booking.findAll(filters);
  }

  async getById(id: number): Promise<BookingDto> {
    const booking = await this.unitOfWork.Booking.findById(id);
    if (!booking) throw new NotFoundError('Booking not found');
    return booking;
  }

  async getByNumber(bookingNumber: string): Promise<BookingDto> {
    const booking = await this.unitOfWork.Booking.findByNumber(bookingNumber);
    if (!booking) throw new NotFoundError('Booking not found');
    return booking;
  }

  async update(id: number, model: UpdateBookingModel, actorUserId: string): Promise<BookingDto> {
    const existing = await this.unitOfWork.Booking.findById(id);
    if (!existing) throw new NotFoundError('Booking not found');

    if (existing.status === BookingStatusEnum.Completed || existing.status === BookingStatusEnum.Cancelled) {
      throw new ConflictError(`This booking is ${BOOKING_STATUS_LABELS[existing.status].toLowerCase()} and can no longer be edited`);
    }

    const pickupAt = model.pickupAt !== undefined ? requireDate(model.pickupAt, 'Pickup time') : toDate(existing.pickupAt)!;
    const returnAt = model.returnAt !== undefined ? toDate(model.returnAt) : toDate(existing.returnAt);

    const vehicleTypeId = model.vehicleTypeId ?? existing.vehicleTypeId;
    const vehicleType = await this.unitOfWork.VehicleType.findById(vehicleTypeId);
    if (!vehicleType) throw new ClientError(`Unknown cab class: ${vehicleTypeId}`);

    const driverId = model.driverId !== undefined ? model.driverId : existing.driverId;
    const vehicleId = model.vehicleId !== undefined ? model.vehicleId : existing.vehicleId;

    // Re-checked on every edit, not only on assign: moving the pickup time can push an
    // already-assigned booking on top of another one.
    if (model.driverId !== undefined || model.vehicleId !== undefined || model.pickupAt !== undefined) {
      await this.resolveAssignment(driverId, vehicleId, pickupAt, returnAt, model.estimatedDurationMinutes ?? existing.estimatedDurationMinutes, id);
    }

    // The fare is recomputed from the merged record, so editing the distance alone still
    // moves the total, while an explicitly supplied line always wins.
    const fare = this.computeFare({ ...existing, ...model, vehicleTypeId }, vehicleType, pickupAt);

    const updated = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.booking.update({
        where: { id },
        data: {
          ...(model.tripType !== undefined && { tripType: model.tripType as TripType }),
          ...(model.source !== undefined && { source: model.source as BookingSource }),

          ...(model.customerName !== undefined && { customerName: model.customerName }),
          ...(model.customerPhone !== undefined && { customerPhone: model.customerPhone }),
          ...(model.customerEmail !== undefined && { customerEmail: model.customerEmail }),
          ...(model.customerId !== undefined && { customerId: model.customerId }),

          ...(model.pickupAddress !== undefined && { pickupAddress: model.pickupAddress }),
          ...(model.pickupLandmark !== undefined && { pickupLandmark: model.pickupLandmark }),
          ...(model.pickupLatitude !== undefined && { pickupLatitude: model.pickupLatitude }),
          ...(model.pickupLongitude !== undefined && { pickupLongitude: model.pickupLongitude }),
          ...(model.dropAddress !== undefined && { dropAddress: model.dropAddress }),
          ...(model.dropLandmark !== undefined && { dropLandmark: model.dropLandmark }),
          ...(model.dropLatitude !== undefined && { dropLatitude: model.dropLatitude }),
          ...(model.dropLongitude !== undefined && { dropLongitude: model.dropLongitude }),

          ...(model.pickupAt !== undefined && { pickupAt }),
          ...(model.returnAt !== undefined && { returnAt }),
          ...(model.durationHours !== undefined && { durationHours: model.durationHours }),
          ...(model.estimatedDistanceKm !== undefined && { estimatedDistanceKm: model.estimatedDistanceKm }),
          ...(model.estimatedDurationMinutes !== undefined && { estimatedDurationMinutes: model.estimatedDurationMinutes }),
          ...(model.actualDistanceKm !== undefined && { actualDistanceKm: model.actualDistanceKm }),

          // Sending `passengers` replaces the whole set, the way `categoryIds` does on a
          // post, and the total is re-derived from it.
          ...(model.passengers !== undefined
            ? { passengers: { deleteMany: {}, create: toPassengerRows(model.passengers) }, passengerCount: headCount(model.passengers) || 1 }
            : model.passengerCount !== undefined && { passengerCount: model.passengerCount }),
          ...(model.luggageCount !== undefined && { luggageCount: model.luggageCount }),
          ...(model.flightNumber !== undefined && { flightNumber: model.flightNumber }),

          ...(model.vehicleTypeId !== undefined && { vehicleTypeId: model.vehicleTypeId }),
          ...(model.vehicleId !== undefined && { vehicleId: model.vehicleId }),
          ...(model.driverId !== undefined && { driverId: model.driverId }),

          ...fare,
          ...(model.paymentMode !== undefined && { paymentMode: model.paymentMode as PaymentMode }),
          paymentStatus: this.paymentStatusFor(model.paymentStatus ?? existing.paymentStatus, fare.totalFare, fare.advancePaid),

          ...(model.specialInstructions !== undefined && { specialInstructions: model.specialInstructions }),
          ...(model.internalNotes !== undefined && { internalNotes: model.internalNotes }),

          updatedById: actorUserId,
        },
        select: bookingSelect,
      });

      return toBookingDto(row);
    });

    return updated;
  }

  async delete(id: number, actorUserId: string): Promise<BookingDto> {
    const existing = await this.unitOfWork.Booking.findById(id);
    if (!existing) throw new NotFoundError('Booking not found');
    return this.unitOfWork.Booking.delete(id, actorUserId);
  }

  async assign(id: number, model: AssignBookingModel, actorUserId: string): Promise<BookingDto> {
    const existing = await this.unitOfWork.Booking.findById(id);
    if (!existing) throw new NotFoundError('Booking not found');

    if (!ACTIVE_BOOKING_STATUSES.includes(existing.status)) {
      throw new ConflictError(`A ${BOOKING_STATUS_LABELS[existing.status].toLowerCase()} booking cannot be assigned`);
    }

    const pickupAt = toDate(existing.pickupAt)!;
    await this.resolveAssignment(model.driverId, model.vehicleId, pickupAt, toDate(existing.returnAt), existing.estimatedDurationMinutes, id);

    // ON_TRIP stays where it is: a trip already under way has a driver, and reassigning
    // mid-trip should not quietly rewind the booking to ASSIGNED.
    const nextStatus = existing.status === BookingStatusEnum.OnTrip ? BookingStatus.ON_TRIP : BookingStatus.ASSIGNED;

    const assigned = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.booking.update({
        where: { id },
        data: {
          driverId: model.driverId,
          vehicleId: model.vehicleId,
          status: nextStatus,
          assignedAt: new Date(),
          updatedById: actorUserId,
          ...(existing.status !== nextStatus && {
            statusHistory: {
              create: {
                fromStatus: existing.status as BookingStatus,
                toStatus: nextStatus,
                note: model.note ?? 'Driver and cab assigned',
                changedById: actorUserId,
              },
            },
          }),
        },
        select: bookingSelect,
      });

      return toBookingDto(row);
    });

    void this.notificationService.notifyBookingAssigned({
      bookingId: assigned.id,
      bookingNumber: assigned.bookingNumber,
      driverName: assigned.driver?.name ?? 'a driver',
      registrationNumber: assigned.vehicle?.registrationNumber ?? '',
      actorUserId,
    });

    return assigned;
  }

  async changeStatus(id: number, model: UpdateBookingStatusModel, actorUserId: string): Promise<BookingDto> {
    const existing = await this.unitOfWork.Booking.findById(id);
    if (!existing) throw new NotFoundError('Booking not found');

    const from = existing.status;
    const to = model.status;

    if (from === to) throw new ClientError(`This booking is already ${BOOKING_STATUS_LABELS[to].toLowerCase()}`);

    const allowed = BOOKING_STATUS_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      const options = allowed.length > 0 ? allowed.map((status) => BOOKING_STATUS_LABELS[status]).join(', ') : 'nothing - it is final';
      throw new ConflictError(`A ${BOOKING_STATUS_LABELS[from].toLowerCase()} booking can only move to: ${options}`);
    }

    // A trip cannot start without someone to drive it.
    if (to === BookingStatusEnum.OnTrip && (existing.driverId == null || existing.vehicleId == null)) {
      throw new ConflictError('Assign a driver and a cab before starting this trip');
    }

    const now = new Date();

    const updated = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.booking.update({
        where: { id },
        data: {
          status: to as BookingStatus,
          ...(to === BookingStatusEnum.OnTrip && { startedAt: now }),
          ...(to === BookingStatusEnum.Completed && { completedAt: now }),
          ...(to === BookingStatusEnum.Cancelled && {
            cancelledAt: now,
            cancellationReason: model.cancellationReason ?? null,
            cancelledById: actorUserId,
          }),
          updatedById: actorUserId,
          statusHistory: {
            create: {
              fromStatus: from as BookingStatus,
              toStatus: to as BookingStatus,
              note: model.note ?? model.cancellationReason ?? null,
              changedById: actorUserId,
            },
          },
        },
        select: bookingSelect,
      });

      // A completed trip is one more on the driver's record. Done inside the same
      // transaction so the count can never drift from the bookings it came from.
      if (to === BookingStatusEnum.Completed && row.driverId != null) {
        await transactionClient.driver.update({ where: { id: row.driverId }, data: { totalTrips: { increment: 1 } } });
      }

      return toBookingDto(row);
    });

    if (to === BookingStatusEnum.Cancelled) {
      void this.notificationService.notifyBookingCancelled({
        bookingId: updated.id,
        bookingNumber: updated.bookingNumber,
        reason: updated.cancellationReason ?? 'No reason given',
        actorUserId,
      });
    } else if (to === BookingStatusEnum.Completed) {
      void this.notificationService.notifyBookingCompleted({
        bookingId: updated.id,
        bookingNumber: updated.bookingNumber,
        totalFare: updated.totalFare,
        balanceDue: updated.balanceDue,
        actorUserId,
      });
    }

    return updated;
  }

  async getSummary(): Promise<BookingSummaryDto> {
    return this.unitOfWork.Booking.getSummary();
  }

  async quoteFare(model: FareQuoteModel): Promise<FareQuoteDto> {
    const vehicleType = await this.unitOfWork.VehicleType.findById(model.vehicleTypeId);
    if (!vehicleType) throw new ClientError(`Unknown cab class: ${model.vehicleTypeId}`);

    const pickupAt = toDate(model.pickupAt) ?? new Date();
    const quote = this.priceTrip(vehicleType, model.estimatedDistanceKm, model.estimatedDurationMinutes ?? null, pickupAt);

    return {
      vehicleTypeId: vehicleType.id,
      estimatedDistanceKm: model.estimatedDistanceKm,
      estimatedDurationMinutes: model.estimatedDurationMinutes ?? null,
      ...quote,
    };
  }

  /* =====================================================================
   * Customer ride flow
   * ===================================================================== */

  /** Prices every published cab class for a pair of coordinates. Nothing is written. */
  async estimate(model: FareEstimateModel): Promise<FareEstimateDto> {
    return this.fareService.estimate(model);
  }

  /**
   * A customer booking their own ride.
   *
   * Everything about the money is the server's: the distance comes from the coordinates,
   * the rates from the fare rule in force, and the total from the same `priceTrip` the
   * estimate used. Nothing in the request can move the fare, which is the point - the
   * customer was shown a quote, and the booking is priced again rather than taking the
   * quote's word for it.
   *
   * The booking is born PENDING with no driver. Assignment happens when a driver accepts.
   */
  async createRide(model: CreateRideBookingModel, customer: { userId: string; name: string; phone: string | null; email: string | null }): Promise<BookingDto> {
    const pickupAt = model.pickupAt ? requireDate(model.pickupAt, 'Pickup time') : new Date();

    const distance = estimateTripDistance(
      { latitude: model.pickupLatitude, longitude: model.pickupLongitude },
      { latitude: model.dropLatitude, longitude: model.dropLongitude },
    );
    if (distance.distanceKm <= 0) throw new ClientError('Pickup and destination are the same place');

    const { card, applied, vehicleType } = await this.fareService.resolvePriceCard(model.vehicleTypeId, pickupAt);
    const priced = this.fareService.priceTrip(card, distance.distanceKm, distance.durationMinutes, pickupAt);

    const passengerCount = model.passengerCount ?? 1;
    if (passengerCount > vehicleType.passengerCapacity) {
      throw new ClientError(`A ${vehicleType.name} seats ${vehicleType.passengerCapacity}. Choose a larger cab for ${passengerCount} passengers.`);
    }

    // One open ride at a time. Without this a rider could flood the request feed, and the
    // "where is my cab" screen would have no single answer to show.
    const open = await this.unitOfWork.Booking.findActiveForCustomer(customer.userId);
    if (open) {
      throw new ConflictError(`You already have a ride in progress (${open.bookingNumber}). Finish or cancel it before booking another.`);
    }

    const totalFare = toMoney(priced.totalFare);

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const bookingNumber = await this.nextBookingNumber(transactionClient);

      const row = await transactionClient.booking.create({
        data: {
          bookingNumber,
          tripType: (model.tripType ?? TripTypeEnum.OneWay) as TripType,
          status: BookingStatus.PENDING,
          source: BookingSource.WEBSITE,

          customerName: (model.customerName ?? customer.name).trim(),
          customerPhone: (model.customerPhone ?? customer.phone ?? '').trim(),
          customerEmail: customer.email,
          customerId: customer.userId,

          pickupAddress: model.pickupAddress,
          pickupLandmark: model.pickupLandmark ?? null,
          pickupLatitude: model.pickupLatitude,
          pickupLongitude: model.pickupLongitude,
          dropAddress: model.dropAddress,
          dropLandmark: model.dropLandmark ?? null,
          dropLatitude: model.dropLatitude,
          dropLongitude: model.dropLongitude,

          pickupAt,
          estimatedDistanceKm: distance.distanceKm,
          estimatedDurationMinutes: distance.durationMinutes,

          passengerCount,
          luggageCount: model.luggageCount ?? 0,

          vehicleTypeId: model.vehicleTypeId,

          baseFare: priced.baseFare,
          distanceFare: priced.distanceFare,
          nightSurcharge: priced.nightSurcharge,
          taxAmount: priced.taxAmount,
          totalFare,
          // The rates, not just the amounts. Copied in here and never touched again, so a
          // fare rule edited next week cannot change what this ride was charged or why.
          perKmRate: card.perKmRate,
          minimumFare: card.minimumFare,
          fareRuleId: applied.fareRuleId,
          advancePaid: 0,
          balanceDue: totalFare,
          paymentMode: PaymentMode.CASH,
          paymentStatus: PaymentStatus.UNPAID,

          specialInstructions: model.specialInstructions ?? null,
          createdById: customer.userId,

          statusHistory: {
            create: { fromStatus: null, toStatus: BookingStatus.PENDING, note: 'Ride requested', changedById: customer.userId },
          },
          // The ledger row is born with the booking, so "what is owed on this ride" has an
          // answer from the first moment rather than from the first payment.
          payment: { create: { amount: totalFare, paymentMethod: PaymentMode.CASH, status: PaymentStatus.UNPAID } },
        },
        select: bookingSelect,
      });

      return toBookingDto(row);
    });

    void this.notificationService.notifyBookingCreated({
      bookingId: created.id,
      bookingNumber: created.bookingNumber,
      customerName: created.customerName,
      pickupAt: created.pickupAt,
      actorUserId: customer.userId,
    });

    // A rider's booking is always born PENDING and unassigned: tell the drivers who can take it.
    void this.notificationService.notifyDriversOfRideRequest({
      bookingId: created.id,
      bookingNumber: created.bookingNumber,
      vehicleTypeId: model.vehicleTypeId,
      vehicleTypeName: vehicleType.name,
      pickupAddress: created.pickupAddress ?? null,
      pickupAt: created.pickupAt,
    });

    return created;
  }

  /** One customer's own rides. The scope comes from the session, never from the query. */
  async getForCustomer(customerUserId: string, filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>> {
    return this.unitOfWork.Booking.findAll({ ...filters, customerId: customerUserId });
  }

  async getActiveForCustomer(customerUserId: string): Promise<BookingDto | null> {
    // Swept here because this is the poll the waiting rider is on: the moment their
    // request times out, this answer flips to null and the screen can say so.
    await this.unitOfWork.Booking.expireStaleRequests(this.requestCutoff());
    return this.unitOfWork.Booking.findActiveForCustomer(customerUserId);
  }

  /**
   * Reads one booking, refusing anyone it does not belong to.
   *
   * Ownership is checked here rather than in the controller because every caller needs the
   * same rule, and a check that lives in one route handler is a check the next route
   * handler forgets.
   */
  async getByIdForActor(id: number, actorUserId: string, isAdmin: boolean): Promise<BookingDto> {
    const booking = await this.getById(id);
    if (isAdmin) return booking;

    if (booking.customerId === actorUserId) return booking;

    const driver = await this.unitOfWork.Driver.findByUserId(actorUserId);
    if (driver && booking.driverId === driver.id) return booking;

    // 404 rather than 403: telling a stranger that booking 812 exists is itself a leak.
    throw new NotFoundError('Booking not found');
  }

  /**
   * A customer calling off their own ride.
   *
   * Allowed up to the moment the meter starts. Once the ride is ON_TRIP it is no longer
   * the customer's to cancel - that is a dispute for the back office, not a button.
   */
  async cancelOwnBooking(id: number, model: CancelBookingModel, customerUserId: string): Promise<BookingDto> {
    const existing = await this.unitOfWork.Booking.findById(id);
    if (!existing) throw new NotFoundError('Booking not found');
    if (existing.customerId !== customerUserId) throw new NotFoundError('Booking not found');

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(existing.status)) {
      throw new ConflictError(`A ride that is ${BOOKING_STATUS_LABELS[existing.status].toLowerCase()} can no longer be cancelled here. Call the office.`);
    }

    const reason = model.cancellationReason?.trim() || 'Cancelled by the customer';
    const driverId = existing.driverId;

    const cancelled = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.booking.update({
        where: { id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: reason,
          cancelledById: customerUserId,
          updatedById: customerUserId,
          statusHistory: {
            create: { fromStatus: existing.status as BookingStatus, toStatus: BookingStatus.CANCELLED, note: reason, changedById: customerUserId },
          },
        },
        select: bookingSelect,
      });

      // The driver, if one had taken it, goes back on the road in the same breath - an
      // availability flag left set by a cancelled ride would strand them.
      if (driverId != null) await this.driverService.syncEngagement(driverId, false, transactionClient);

      return toBookingDto(row);
    });

    const driver = driverId != null ? await this.unitOfWork.Driver.findById(driverId) : null;

    void this.notificationService.notifyRideEvent({
      bookingId: cancelled.id,
      bookingNumber: cancelled.bookingNumber,
      event: 'CANCELLED',
      customerUserId: cancelled.customerId,
      driverUserId: driver?.userId ?? null,
      reason,
      actorUserId: customerUserId,
    });

    return cancelled;
  }

  /* =====================================================================
   * Driver ride flow
   * ===================================================================== */

  /** Anything older than this is no longer a live request. */
  private requestCutoff(): Date {
    return new Date(Date.now() - REQUEST_TTL_MINUTES * 60_000);
  }

  /** The open requests this driver may take, minus the ones they have passed on. */
  async getOpenRequests(driverUserId: string): Promise<RideRequestDto[]> {
    const driver = await this.driverService.getByUserId(driverUserId);
    // Swept here so a driver's feed never shows a request the rider gave up on.
    await this.unitOfWork.Booking.expireStaleRequests(this.requestCutoff());
    return this.unitOfWork.Booking.findOpenRequests(50, driver.id);
  }

  /**
   * A driver taking a ride.
   *
   * The race is the whole problem here, and it is settled by the database rather than by
   * checking first and writing second. `claimForDriver` issues a conditional UPDATE whose
   * `where` restates what the driver believed - still PENDING, still unassigned - so two
   * drivers pressing accept at the same instant both run it, PostgreSQL serialises them,
   * and exactly one updates a row. The other updates none and is told the ride is gone.
   *
   * There is no read-then-write window to lose, no row lock to hold across a round trip,
   * and no partial assignment: the claim, the status history and the driver's availability
   * all commit together or not at all.
   */
  async acceptRide(bookingId: number, driverUserId: string): Promise<BookingDto> {
    const driver = await this.driverService.getByUserId(driverUserId);
    await this.driverService.assertCanAcceptRides(driver);

    await this.unitOfWork.Booking.expireStaleRequests(this.requestCutoff());

    const booking = await this.unitOfWork.Booking.findById(bookingId);
    if (!booking) throw new NotFoundError('That ride request no longer exists');
    if (booking.status !== BookingStatusEnum.Pending || booking.driverId != null) {
      throw new ConflictError('Another driver has already taken this ride');
    }

    const vehicle = await this.unitOfWork.Vehicle.findPrimaryForDriver(driver.id);
    if (!vehicle) throw new ConflictError('Register an active vehicle before accepting rides');

    if (vehicle.vehicleTypeId !== booking.vehicleTypeId) {
      const wanted = await this.unitOfWork.VehicleType.findById(booking.vehicleTypeId);
      throw new ConflictError(`This rider booked a ${wanted?.name ?? 'different cab class'}, which your cab is not.`);
    }

    const accepted = await this.unitOfWork.transaction(async (transactionClient) => {
      const claimed = await this.unitOfWork.Booking.claimForDriver(bookingId, driver.id, vehicle.id, driverUserId, transactionClient);

      if (claimed === 0) {
        throw new ConflictError('Another driver has already taken this ride');
      }

      await transactionClient.bookingStatusHistory.create({
        data: {
          bookingId,
          fromStatus: BookingStatus.PENDING,
          toStatus: BookingStatus.ASSIGNED,
          note: `Accepted by ${driver.name}`,
          changedById: driverUserId,
        },
      });

      await this.driverService.syncEngagement(driver.id, true, transactionClient);

      const row = await transactionClient.booking.findUniqueOrThrow({ where: { id: bookingId }, select: bookingSelect });
      return toBookingDto(row);
    });

    void this.notificationService.notifyRideEvent({
      bookingId: accepted.id,
      bookingNumber: accepted.bookingNumber,
      event: 'ACCEPTED',
      customerUserId: accepted.customerId,
      driverUserId,
      driverName: driver.name,
      registrationNumber: vehicle.registrationNumber,
      actorUserId: driverUserId,
    });

    return accepted;
  }

  /** A driver passing on a request. It leaves their feed and stays available to everyone else. */
  async rejectRide(bookingId: number, driverUserId: string, reason?: string | null): Promise<void> {
    const driver = await this.driverService.getByUserId(driverUserId);

    const booking = await this.unitOfWork.Booking.findById(bookingId);
    if (!booking) throw new NotFoundError('That ride request no longer exists');
    if (booking.driverId === driver.id) {
      throw new ConflictError('You have already accepted this ride. Call the office to hand it back.');
    }

    await this.unitOfWork.Booking.rejectForDriver(bookingId, driver.id, reason?.trim() || null);
  }

  /** The ride this driver is on, if any. */
  async getActiveForDriver(driverUserId: string): Promise<BookingDto | null> {
    const driver = await this.driverService.getByUserId(driverUserId);
    return this.unitOfWork.Booking.findActiveForDriver(driver.id);
  }

  /** This driver's rides, filtered as asked but always scoped to them. */
  async getForDriver(driverUserId: string, filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>> {
    const driver = await this.driverService.getByUserId(driverUserId);
    return this.unitOfWork.Booking.findAll({ ...filters, driverId: driver.id });
  }

  /**
   * A driver moving their own ride along: ARRIVED, then ON_TRIP, then COMPLETED.
   *
   * Two checks, both server-side. The ride must be theirs - a driver cannot touch another
   * driver's trip - and the move must be one `DRIVER_STATUS_TRANSITIONS` allows from where
   * the ride actually is, which is narrower than what a dispatcher may do. Completing also
   * frees the driver and settles the ledger's amount against the final fare.
   */
  async updateRideStatus(bookingId: number, model: UpdateRideStatusModel, driverUserId: string): Promise<BookingDto> {
    const driver = await this.driverService.getByUserId(driverUserId);

    const existing = await this.unitOfWork.Booking.findById(bookingId);
    if (!existing) throw new NotFoundError('Ride not found');
    if (existing.driverId !== driver.id) throw new ForbiddenError('This ride belongs to another driver');

    const allowed = DRIVER_STATUS_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(model.status)) {
      const options = allowed.length > 0 ? allowed.map((status) => BOOKING_STATUS_LABELS[status]).join(', ') : 'nothing - it is finished';
      throw new ConflictError(`A ride that is ${BOOKING_STATUS_LABELS[existing.status].toLowerCase()} can only move to: ${options}`);
    }

    const now = new Date();
    const completing = model.status === BookingStatusEnum.Completed;

    // Completing with a measured distance re-prices the trip from the same card the quote
    // used, so the final fare is the real journey rather than the estimate - and still not
    // a number the driver typed.
    let finalFare = existing.totalFare;
    if (completing && model.actualDistanceKm != null && model.actualDistanceKm > 0) {
      const { card } = await this.fareService.resolvePriceCard(existing.vehicleTypeId, toDate(existing.pickupAt) ?? now);
      const repriced = this.fareService.priceTrip(card, model.actualDistanceKm, existing.estimatedDurationMinutes, toDate(existing.pickupAt) ?? now);
      finalFare = toMoney(repriced.totalFare + existing.tollCharge + existing.parkingCharge + existing.extraCharge - existing.discountAmount);
    }

    const updated = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.booking.update({
        where: { id: bookingId },
        data: {
          status: model.status as BookingStatus,
          ...(model.status === BookingStatusEnum.Arrived && { arrivedAt: now }),
          ...(model.status === BookingStatusEnum.OnTrip && { startedAt: now }),
          ...(completing && {
            completedAt: now,
            ...(model.actualDistanceKm != null && { actualDistanceKm: model.actualDistanceKm }),
            totalFare: finalFare,
            balanceDue: toMoney(Math.max(0, finalFare - existing.advancePaid)),
          }),
          updatedById: driverUserId,
          statusHistory: {
            create: {
              fromStatus: existing.status as BookingStatus,
              toStatus: model.status as BookingStatus,
              note: model.note ?? null,
              changedById: driverUserId,
            },
          },
        },
        select: bookingSelect,
      });

      if (completing) {
        await transactionClient.driver.update({ where: { id: driver.id }, data: { totalTrips: { increment: 1 } } });
        await this.driverService.syncEngagement(driver.id, false, transactionClient);

        // The ledger follows the final fare. Upserted rather than updated because a booking
        // raised before payments were tracked has no row yet.
        await transactionClient.payment.upsert({
          where: { bookingId },
          create: { bookingId, amount: toMoney(Math.max(0, finalFare - existing.advancePaid)), paymentMethod: PaymentMode.CASH },
          update: { amount: toMoney(Math.max(0, finalFare - existing.advancePaid)) },
        });
      }

      return toBookingDto(row);
    });

    void this.notificationService.notifyRideEvent({
      bookingId: updated.id,
      bookingNumber: updated.bookingNumber,
      event: completing ? 'COMPLETED' : model.status === BookingStatusEnum.Arrived ? 'ARRIVED' : 'STARTED',
      customerUserId: updated.customerId,
      driverUserId,
      driverName: driver.name,
      totalFare: updated.totalFare,
      actorUserId: driverUserId,
      notifyAdmins: completing,
    });

    return updated;
  }

  /**
   * `GADDI-<yyyymmdd>-<4-digit sequence>`.
   *
   * Allocated inside the caller's transaction from that day's count, then probed for a
   * clash: two bookings created in the same instant would otherwise land on the same
   * number. The column is unique, so the worst case without this loop is a failed insert,
   * not a duplicate.
   */
  private async nextBookingNumber(transactionClient: Prisma.TransactionClient): Promise<string> {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const todayCount = await transactionClient.booking.count({ where: { createdAt: { gte: start, lt: end } } });

    for (let offset = 1; offset <= 50; offset += 1) {
      const candidate = `GADDI-${stamp}-${String(todayCount + offset).padStart(4, '0')}`;
      const taken = await transactionClient.booking.findUnique({ where: { bookingNumber: candidate }, select: { id: true } });
      if (!taken) return candidate;
    }

    // Fifty collisions in one transaction is not a sequence problem; fall back to something
    // that cannot collide rather than spinning.
    return `GADDI-${stamp}-${Date.now().toString().slice(-6)}`;
  }

  /**
   * Validates a driver/cab pairing and refuses a double booking.
   *
   * The window is the trip itself padded by a turnaround either side, so a driver finishing
   * a city run at 10:00 is not offered a 10:05 airport pickup across town.
   */
  private async resolveAssignment(
    driverId: number | null,
    vehicleId: number | null,
    pickupAt: Date,
    returnAt: Date | null,
    estimatedDurationMinutes: number | null,
    exceptBookingId?: number,
  ): Promise<{ isComplete: boolean }> {
    if (driverId == null && vehicleId == null) return { isComplete: false };

    const [driver, vehicle] = await Promise.all([
      driverId != null ? this.unitOfWork.Driver.findById(driverId) : Promise.resolve(null),
      vehicleId != null ? this.unitOfWork.Vehicle.findById(vehicleId) : Promise.resolve(null),
    ]);

    if (driverId != null) {
      if (!driver) throw new ClientError(`Unknown driver: ${driverId}`);
      if (!ASSIGNABLE_DRIVER_STATUSES.includes(driver.status)) {
        throw new ConflictError(`${driver.name} is suspended and cannot be given a booking`);
      }
    }

    if (vehicleId != null) {
      if (!vehicle) throw new ClientError(`Unknown cab: ${vehicleId}`);
      if (vehicle.status !== VehicleStatusEnum.Active) {
        throw new ConflictError(`${vehicle.registrationNumber} is not active and cannot be given a booking`);
      }
    }

    const tripMinutes = estimatedDurationMinutes && estimatedDurationMinutes > 0 ? estimatedDurationMinutes : DEFAULT_TRIP_MINUTES;
    const from = new Date(pickupAt.getTime() - TURNAROUND_MINUTES * 60_000);
    const endOfTrip = returnAt ?? new Date(pickupAt.getTime() + tripMinutes * 60_000);
    const to = new Date(endOfTrip.getTime() + TURNAROUND_MINUTES * 60_000);

    const clashes = await this.unitOfWork.Booking.findClashes({
      driverId: driverId ?? undefined,
      vehicleId: vehicleId ?? undefined,
      from,
      to,
      exceptBookingId,
    });

    if (clashes.length > 0) {
      const clash = clashes[0]!;
      const who = driverId != null && clash.driver?.id === driverId ? (driver?.name ?? 'That driver') : (vehicle?.registrationNumber ?? 'That cab');
      throw new ConflictError(`${who} is already booked for ${clash.bookingNumber} at ${new Date(clash.pickupAt).toLocaleString()}`);
    }

    return { isComplete: driverId != null && vehicleId != null };
  }

  /**
   * Prices a trip from the cab class's card.
   *
   * The base fare covers the first `baseKm`; only the distance beyond that is charged per
   * kilometre. A night pickup adds its percentage, and the minimum fare is a floor applied
   * last, so a very short trip still earns the class's minimum.
   */
  private priceTrip(
    vehicleType: VehicleTypeDto,
    distanceKm: number,
    durationMinutes: number | null,
    pickupAt: Date,
  ): { baseFare: number; distanceFare: number; nightSurcharge: number; taxAmount: number; totalFare: number; minimumFareApplied: boolean } {
    const baseFare = vehicleType.baseFare;
    const chargeableKm = Math.max(0, distanceKm - vehicleType.baseKm);
    const distanceFare = toMoney(chargeableKm * vehicleType.perKmRate + (durationMinutes ?? 0) * vehicleType.perMinuteRate);

    const subtotal = baseFare + distanceFare;
    const nightSurcharge = isNightPickup(pickupAt) ? toMoney((subtotal * vehicleType.nightSurchargePercent) / 100) : 0;

    const beforeMinimum = subtotal + nightSurcharge;
    const minimumFareApplied = beforeMinimum < vehicleType.minimumFare;
    const totalFare = toMoney(minimumFareApplied ? vehicleType.minimumFare : beforeMinimum);

    return { baseFare: toMoney(baseFare), distanceFare, nightSurcharge, taxAmount: 0, totalFare, minimumFareApplied };
  }

  /**
   * Builds the fare columns for a write.
   *
   * Any line the caller sent is taken as given - the admin is allowed to overrule the price
   * card. Anything omitted is quoted from the cab class. The total is only recomputed when
   * the caller did not send one, and `balanceDue` is always derived, never accepted.
   */
  private computeFare(
    model: Partial<CreateBookingModel>,
    vehicleType: VehicleTypeDto,
    pickupAt: Date,
  ): {
    baseFare: number;
    distanceFare: number;
    waitingCharge: number;
    nightSurcharge: number;
    tollCharge: number;
    parkingCharge: number;
    extraCharge: number;
    discountAmount: number;
    taxAmount: number;
    totalFare: number;
    advancePaid: number;
    balanceDue: number;
  } {
    const distanceKm = model.actualDistanceKm ?? model.estimatedDistanceKm ?? 0;
    const quote = this.priceTrip(vehicleType, distanceKm, model.estimatedDurationMinutes ?? null, pickupAt);

    const baseFare = toMoney(model.baseFare ?? quote.baseFare);
    const distanceFare = toMoney(model.distanceFare ?? quote.distanceFare);
    const nightSurcharge = toMoney(model.nightSurcharge ?? quote.nightSurcharge);
    const waitingCharge = toMoney(model.waitingCharge ?? 0);
    const tollCharge = toMoney(model.tollCharge ?? 0);
    const parkingCharge = toMoney(model.parkingCharge ?? 0);
    const extraCharge = toMoney(model.extraCharge ?? 0);
    const discountAmount = toMoney(model.discountAmount ?? 0);
    const taxAmount = toMoney(model.taxAmount ?? 0);

    const computed = toMoney(
      Math.max(0, baseFare + distanceFare + nightSurcharge + waitingCharge + tollCharge + parkingCharge + extraCharge + taxAmount - discountAmount)
    );

    const totalFare = toMoney(model.totalFare ?? computed);
    const advancePaid = toMoney(Math.min(model.advancePaid ?? 0, totalFare));

    return {
      baseFare,
      distanceFare,
      waitingCharge,
      nightSurcharge,
      tollCharge,
      parkingCharge,
      extraCharge,
      discountAmount,
      taxAmount,
      totalFare,
      advancePaid,
      balanceDue: toMoney(totalFare - advancePaid),
    };
  }

  /**
   * Keeps the payment status honest. An explicit REFUNDED is respected; otherwise the
   * status follows the money, so a booking cannot read "Paid" with a balance outstanding.
   */
  private paymentStatusFor(requested: PaymentStatusType | undefined, totalFare: number, advancePaid: number): PaymentStatus {
    if (requested === PaymentStatusEnum.Refunded) return PaymentStatus.REFUNDED;
    if (totalFare > 0 && advancePaid >= totalFare) return PaymentStatus.PAID;
    if (advancePaid > 0) return PaymentStatus.PARTIALLY_PAID;
    return PaymentStatus.UNPAID;
  }
}
