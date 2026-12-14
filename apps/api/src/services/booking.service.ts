import {
  AvailabilityStatus,
  BOOKING_REQUEST_TTL_MINUTES,
  BookingEventType,
  BookingListParams,
  BookingStatus,
  canTransitionBooking,
  CancelBookingDto,
  CreateBookingDto,
  CUSTOMER_CANCELLABLE_STATUSES,
  IBooking,
  PaginatedData,
  PaymentMethod,
  PaymentStatus,
  UpdateBookingStatusDto,
  UserRole,
  VerificationStatus,
} from '@taxi/shared';
import { Prisma } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { BookingWithRelations, DriverWithRelations } from '../database/prisma.includes';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';
import {
  IBookingRepository,
  IDriverAvailabilityRepository,
  IDriverRepository,
  ILocationRepository,
  IPaymentRepository,
} from '../interfaces/repositories';
import {
  IBookingService,
  IDriverService,
  IFareService,
  IRealtimeService,
} from '../interfaces/services';
import { toBookingModel } from '../mappers/booking.mapper';
import { AppError } from '../utils/app-error';
import { generateBookingNumber } from '../utils/booking-number';
import { generateStartOtp } from '../utils/start-otp';
import { toPaginated } from '../utils/pagination';

const OPEN_REQUESTS_LIMIT = 20;

@injectable()
export class BookingService implements IBookingService {
  constructor(
    @inject(TYPES.BookingRepository) private readonly bookingRepository: IBookingRepository,
    @inject(TYPES.LocationRepository) private readonly locationRepository: ILocationRepository,
    @inject(TYPES.PaymentRepository) private readonly paymentRepository: IPaymentRepository,
    @inject(TYPES.DriverRepository) private readonly driverRepository: IDriverRepository,
    @inject(TYPES.DriverAvailabilityRepository)
    private readonly availabilityRepository: IDriverAvailabilityRepository,
    @inject(TYPES.DriverService) private readonly driverService: IDriverService,
    @inject(TYPES.FareService) private readonly fareService: IFareService,
    @inject(TYPES.RealtimeService) private readonly realtime: IRealtimeService,
    @inject(TYPES.TransactionManager) private readonly transactions: ITransactionManager,
  ) {}

  // ───────────────────────────── Customer ─────────────────────────────

  async create(customerId: string, dto: CreateBookingDto): Promise<IBooking> {
    await this.expireStaleRequests();
    if (await this.bookingRepository.findActiveForCustomer(customerId)) {
      throw AppError.conflict('You already have a ride in progress. Finish or cancel it first.');
    }

    const estimate = await this.fareService.estimate({ pickup: dto.pickup, dropoff: dto.dropoff });

    const booking = await this.transactions.run(async (tx) => {
      const [pickup, dropoff] = await Promise.all([
        this.locationRepository.create(dto.pickup, tx),
        this.locationRepository.create(dto.dropoff, tx),
      ]);
      return this.bookingRepository.create(
        {
          bookingNumber: generateBookingNumber(),
          customerId,
          pickupLocationId: pickup.id,
          dropoffLocationId: dropoff.id,
          fareRuleId: estimate.fareRuleId,
          distanceKm: estimate.distanceKm,
          estimatedDurationMin: estimate.estimatedDurationMin,
          baseFare: estimate.baseFare,
          perKmRate: estimate.perKmRate,
          estimatedFare: estimate.estimatedFare,
        },
        tx,
      );
    });

    // The rider watches "finding a driver"; every online driver gets a nudge to
    // refetch the queue (the queue itself stays behind the REST check).
    this.announce(booking, BookingEventType.REQUESTED);
    this.realtime.notifyRideRequestsChanged(booking.id, 'NEW');

    return toBookingModel(booking);
  }

  async listForCustomer(
    customerId: string,
    params: BookingListParams,
  ): Promise<PaginatedData<IBooking>> {
    await this.expireStaleRequests();
    const result = await this.bookingRepository.findMany(params, { customerId });
    return toPaginated(result, params, (booking) => toBookingModel(booking, true));
  }

  // ───────────────────────────── Shared ─────────────────────────────

  async getById(actor: AuthUser, id: string): Promise<IBooking> {
    await this.expireStaleRequests();
    const booking = await this.findOrThrow(id);
    await this.assertCanView(actor, booking);
    const isOwningCustomer = actor.role === UserRole.CUSTOMER && booking.customerId === actor.id;
    return toBookingModel(booking, isOwningCustomer);
  }

  async getActive(actor: AuthUser): Promise<IBooking | null> {
    await this.expireStaleRequests();
    if (actor.role === UserRole.CUSTOMER) {
      const booking = await this.bookingRepository.findActiveForCustomer(actor.id);
      return booking ? toBookingModel(booking, true) : null;
    }
    if (actor.role === UserRole.DRIVER) {
      const driver = await this.driverService.getEntityByUserId(actor.id);
      const booking = await this.bookingRepository.findActiveForDriver(driver.id);
      return booking ? toBookingModel(booking) : null;
    }
    return null;
  }

  async cancel(actor: AuthUser, id: string, dto: CancelBookingDto): Promise<IBooking> {
    const booking = await this.findOrThrow(id);

    if (actor.role === UserRole.CUSTOMER) {
      if (booking.customerId !== actor.id) throw AppError.notFound('Booking');
      if (!CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status)) {
        throw AppError.conflict(
          booking.status === BookingStatus.STARTED
            ? 'A ride that has already started cannot be cancelled'
            : 'This ride can no longer be cancelled',
        );
      }
    } else if (!canTransitionBooking(booking.status, BookingStatus.CANCELLED)) {
      // Admins may also stop a STARTED ride (e.g. an incident).
      if (booking.status !== BookingStatus.STARTED) {
        throw AppError.conflict('This ride can no longer be cancelled');
      }
    }

    const cancelled = await this.transactions.run(async (tx) => {
      const updated = await this.bookingRepository.update(
        id,
        {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelledBy: actor.role,
          cancellationReason: dto.reason?.trim() || null,
        },
        tx,
      );
      if (booking.driverId) {
        await this.releaseDriver(booking.driverId, tx);
      }
      return updated;
    });

    this.announce(cancelled, BookingEventType.CANCELLED);
    if (booking.status === BookingStatus.REQUESTED) {
      // It was still in the open queue — take it off every driver's screen.
      this.realtime.notifyRideRequestsChanged(id, 'CANCELLED');
    }

    return toBookingModel(cancelled);
  }

  // ───────────────────────────── Driver ─────────────────────────────

  async listForDriver(userId: string, params: BookingListParams): Promise<PaginatedData<IBooking>> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const result = await this.bookingRepository.findMany(params, { driverId: driver.id });
    return toPaginated(result, params, toBookingModel);
  }

  async listOpenRequests(userId: string): Promise<IBooking[]> {
    const driver = await this.driverService.getEntityByUserId(userId);
    // Only verified, online drivers see the request queue.
    if (
      driver.verificationStatus !== VerificationStatus.VERIFIED ||
      driver.availability?.status !== AvailabilityStatus.ONLINE
    ) {
      return [];
    }
    await this.expireStaleRequests();
    const requests = await this.bookingRepository.findOpenRequests(
      driver.id,
      this.requestCutoff(),
      OPEN_REQUESTS_LIMIT,
    );
    return requests.map((booking) => toBookingModel(booking));
  }

  async accept(userId: string, id: string): Promise<IBooking> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const vehicle = this.assertDriverCanTakeRide(driver);
    const booking = await this.findOrThrow(id);

    if (booking.status !== BookingStatus.REQUESTED || booking.driverId) {
      throw AppError.conflict('This ride is no longer available — another driver may have taken it');
    }
    if (booking.requestedAt < this.requestCutoff()) {
      throw AppError.conflict('This ride request has expired');
    }

    // First driver to accept wins: the conditional update only matches an unassigned ride.
    const accepted = await this.transactions.run(async (tx) => {
      const assigned = await this.bookingRepository.assignDriver(id, driver.id, vehicle.id, tx);
      if (!assigned) {
        throw AppError.conflict('This ride was just accepted by another driver');
      }
      await this.availabilityRepository.setStatus(driver.id, AvailabilityStatus.ON_TRIP, tx);
      return this.bookingRepository.findById(id, tx);
    });

    this.announce(accepted!, BookingEventType.ACCEPTED);
    // Whoever else had it on screen loses it now.
    this.realtime.notifyRideRequestsChanged(id, 'TAKEN');

    return toBookingModel(accepted!);
  }

  async reject(userId: string, id: string): Promise<void> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const booking = await this.findOrThrow(id);
    if (booking.status !== BookingStatus.REQUESTED) {
      throw AppError.conflict('Only pending ride requests can be declined');
    }
    await this.bookingRepository.addRejection(id, driver.id);
  }

  async updateStatus(userId: string, id: string, dto: UpdateBookingStatusDto): Promise<IBooking> {
    const driver = await this.driverService.getEntityByUserId(userId);
    const booking = await this.findOrThrow(id);
    if (booking.driverId !== driver.id) throw AppError.notFound('Booking');

    if (!canTransitionBooking(booking.status, dto.status)) {
      throw AppError.conflict(`A ride cannot move from ${booking.status} to ${dto.status}`);
    }

    const now = new Date();
    if (dto.status === BookingStatus.ARRIVED) {
      // Issue the one-time start code. Only the customer's reads reveal it;
      // the rider shares it in person, which proves the pickup happened.
      const arrived = await this.bookingRepository.update(id, {
        status: dto.status,
        arrivedAt: now,
        startOtp: generateStartOtp(),
      });
      // The customer's copy of this event carries the fresh start code.
      this.announce(arrived, BookingEventType.ARRIVED);
      return toBookingModel(arrived);
    }
    if (dto.status === BookingStatus.STARTED) {
      // Rides from before the start-code feature have none stored — let them through.
      if (booking.startOtp) {
        if (!dto.otp) {
          throw AppError.badRequest(
            'Enter the 4-digit start code — the rider sees it in their app.',
          );
        }
        if (dto.otp !== booking.startOtp) {
          throw AppError.badRequest(
            'That start code is incorrect. Ask the rider for the code shown in their app.',
          );
        }
      }
      // The code is one-time: clear it the moment the trip starts.
      const started = await this.bookingRepository.update(id, {
        status: dto.status,
        startedAt: now,
        startOtp: null,
      });
      this.announce(started, BookingEventType.STARTED);
      return toBookingModel(started);
    }

    // COMPLETED: settle fare, open a cash payment, free the driver — atomically.
    const completed = await this.transactions.run(async (tx) => {
      const finalFare = booking.estimatedFare;
      await this.bookingRepository.update(
        id,
        { status: BookingStatus.COMPLETED, completedAt: now, finalFare },
        tx,
      );
      await this.paymentRepository.create(
        {
          bookingId: id,
          amount: finalFare,
          method: PaymentMethod.CASH,
          status: PaymentStatus.PENDING,
        },
        tx,
      );
      await this.driverRepository.incrementTotalRides(driver.id, tx);
      await this.availabilityRepository.setStatus(driver.id, AvailabilityStatus.ONLINE, tx);
      return this.bookingRepository.findById(id, tx);
    });

    this.announce(completed!, BookingEventType.COMPLETED);

    return toBookingModel(completed!);
  }

  // ───────────────────────────── Admin ─────────────────────────────

  async listAll(params: BookingListParams): Promise<PaginatedData<IBooking>> {
    await this.expireStaleRequests();
    const result = await this.bookingRepository.findMany(params);
    return toPaginated(result, params, toBookingModel);
  }

  // ───────────────────────────── Helpers ─────────────────────────────

  private async findOrThrow(id: string): Promise<BookingWithRelations> {
    const booking = await this.bookingRepository.findById(id);
    if (!booking) throw AppError.notFound('Booking');
    return booking;
  }

  private async assertCanView(actor: AuthUser, booking: BookingWithRelations): Promise<void> {
    if (actor.role === UserRole.ADMIN) return;
    if (actor.role === UserRole.CUSTOMER && booking.customerId === actor.id) return;
    if (actor.role === UserRole.DRIVER) {
      const driver = await this.driverService.getEntityByUserId(actor.id);
      const isAssigned = booking.driverId === driver.id;
      const isOpenRequest = booking.status === BookingStatus.REQUESTED && !booking.driverId;
      if (isAssigned || isOpenRequest) return;
    }
    // 404 rather than 403 so ride ids can't be probed.
    throw AppError.notFound('Booking');
  }

  private assertDriverCanTakeRide(driver: DriverWithRelations) {
    if (driver.verificationStatus !== VerificationStatus.VERIFIED) {
      throw AppError.forbidden('Your account must be verified before accepting rides');
    }
    if (driver.availability?.status === AvailabilityStatus.ON_TRIP) {
      throw AppError.conflict('Finish your current ride before accepting a new one');
    }
    if (driver.availability?.status !== AvailabilityStatus.ONLINE) {
      throw AppError.conflict('Go online to accept ride requests');
    }
    const vehicle = driver.vehicles.find((v) => v.isActive);
    if (!vehicle) throw AppError.unprocessable('Set an active vehicle before accepting rides');
    return vehicle;
  }

  /** Put the driver back in the pool if they were on this trip. */
  private async releaseDriver(driverId: string, tx: Prisma.TransactionClient) {
    const availability = await this.availabilityRepository.findByDriverId(driverId, tx);
    if (availability?.status === AvailabilityStatus.ON_TRIP) {
      await this.availabilityRepository.setStatus(driverId, AvailabilityStatus.ONLINE, tx);
    }
  }

  /**
   * Push one ride change over the socket.
   *
   * The booking is mapped twice on purpose: the customer's copy may carry the
   * start code, the driver's and the admins' never may. Fire-and-forget — a
   * realtime hiccup must never fail the request that caused it, and every
   * client still polls as a safety net.
   */
  private announce(booking: BookingWithRelations, event: BookingEventType): void {
    this.realtime.broadcastBooking({
      event,
      forCustomer: toBookingModel(booking, true),
      forStaff: toBookingModel(booking),
    });
  }

  private requestCutoff(): Date {
    return new Date(Date.now() - BOOKING_REQUEST_TTL_MINUTES * 60_000);
  }

  /** Lazy expiry keeps the "searching" state honest without a background job. */
  private async expireStaleRequests(): Promise<void> {
    await this.bookingRepository.expireStaleRequests(this.requestCutoff());
  }
}
