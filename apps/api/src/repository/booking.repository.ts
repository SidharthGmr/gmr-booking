import {
  ACTIVE_BOOKING_STATUSES,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingSummaryDto,
  ListResponseDto,
  PaymentDto,
  ReviewDto,
  RideRequestDto,
} from "@cms/types";
import { BookingSource, BookingStatus, PaymentStatus, Prisma, TripType } from "@prisma/client";
import prisma from "../config/prisma";
import { toNullableNumber, toNumber } from "../utils/decimal.util";
import { AvailabilityQuery, IBookingRepository } from "./interfaces/ibooking.repository";

const SORTABLE_COLUMNS = new Set([
  'bookingNumber',
  'pickupAt',
  'status',
  'tripType',
  'customerName',
  'totalFare',
  'createdAt',
  'updatedAt',
  'id',
]);

const vehicleTypeSummary = { id: true, name: true, slug: true } satisfies Prisma.VehicleTypeSelect;
const driverSummary = { id: true, name: true, phone: true } satisfies Prisma.DriverSelect;
const vehicleSummary = { id: true, registrationNumber: true, make: true, model: true } satisfies Prisma.VehicleSelect;

/** The ledger row as nested inside a booking. */
const paymentSelect = {
  id: true,
  bookingId: true,
  amount: true,
  paymentMethod: true,
  status: true,
  collectedAt: true,
  collectedById: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  booking: { select: { bookingNumber: true } },
} satisfies Prisma.PaymentSelect;

const reviewSelect = {
  id: true,
  bookingId: true,
  customerId: true,
  driverId: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  booking: { select: { bookingNumber: true } },
  customer: { select: { name: true } },
  driver: { select: { name: true } },
} satisfies Prisma.ReviewSelect;

export const toPaymentDto = (row: Prisma.PaymentGetPayload<{ select: typeof paymentSelect }>): PaymentDto => ({
  id: row.id,
  bookingId: row.bookingId,
  bookingNumber: row.booking.bookingNumber,
  amount: toNumber(row.amount),
  paymentMethod: row.paymentMethod,
  status: row.status,
  collectedAt: row.collectedAt,
  collectedById: row.collectedById,
  notes: row.notes,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export const toReviewDto = (row: Prisma.ReviewGetPayload<{ select: typeof reviewSelect }>): ReviewDto => ({
  id: row.id,
  bookingId: row.bookingId,
  bookingNumber: row.booking.bookingNumber,
  customerId: row.customerId,
  customerName: row.customer.name,
  driverId: row.driverId,
  driverName: row.driver.name,
  rating: row.rating,
  comment: row.comment,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export { paymentSelect, reviewSelect };

/** List rows leave out the fare breakdown, the notes and the history: a table needs none of it. */
const listSelect = {
  id: true,
  bookingNumber: true,
  tripType: true,
  status: true,
  source: true,
  customerId: true,
  customerName: true,
  customerPhone: true,
  pickupAddress: true,
  dropAddress: true,
  pickupAt: true,
  returnAt: true,
  passengerCount: true,
  totalFare: true,
  advancePaid: true,
  balanceDue: true,
  paymentStatus: true,
  createdAt: true,
  updatedAt: true,
  vehicleType: { select: vehicleTypeSummary },
  vehicle: { select: vehicleSummary },
  driver: { select: driverSummary },
  // Only whether one exists: the list hides the "rate this ride" prompt once it does, and
  // does not need the review itself.
  review: { select: { id: true } },
} satisfies Prisma.BookingSelect;

/**
 * A ride request as a driver sees it while deciding.
 *
 * The customer's phone number is absent deliberately - it arrives with the ride, not with
 * the offer.
 */
const rideRequestSelect = {
  id: true,
  bookingNumber: true,
  tripType: true,
  customerName: true,
  pickupAddress: true,
  pickupLandmark: true,
  dropAddress: true,
  pickupAt: true,
  estimatedDistanceKm: true,
  estimatedDurationMinutes: true,
  passengerCount: true,
  luggageCount: true,
  totalFare: true,
  specialInstructions: true,
  createdAt: true,
  vehicleType: { select: vehicleTypeSummary },
} satisfies Prisma.BookingSelect;

/** The full admin record. `internalNotes` is in; `deletedById` and the soft-delete stamp are not. */
export const bookingSelect = {
  ...listSelect,
  customerEmail: true,
  customerId: true,
  pickupLandmark: true,
  pickupLatitude: true,
  pickupLongitude: true,
  dropLandmark: true,
  dropLatitude: true,
  dropLongitude: true,
  durationHours: true,
  estimatedDistanceKm: true,
  estimatedDurationMinutes: true,
  actualDistanceKm: true,
  luggageCount: true,
  flightNumber: true,
  vehicleTypeId: true,
  vehicleId: true,
  driverId: true,
  baseFare: true,
  distanceFare: true,
  waitingCharge: true,
  perKmRate: true,
  minimumFare: true,
  fareRuleId: true,
  nightSurcharge: true,
  tollCharge: true,
  parkingCharge: true,
  extraCharge: true,
  discountAmount: true,
  taxAmount: true,
  paymentMode: true,
  specialInstructions: true,
  internalNotes: true,
  assignedAt: true,
  acceptedAt: true,
  arrivedAt: true,
  startedAt: true,
  completedAt: true,
  cancelledAt: true,
  cancellationReason: true,
  createdById: true,
  updatedById: true,
  payment: { select: paymentSelect },
  statusHistory: {
    orderBy: { changedAt: 'desc' },
    select: { id: true, fromStatus: true, toStatus: true, note: true, changedById: true, changedAt: true },
  },
  // Primary first, so the name the driver should ask for leads the list.
  passengers: {
    orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }],
    select: {
      id: true,
      fullName: true,
      phone: true,
      adultCount: true,
      childCount: true,
      infantCount: true,
      seatsRequired: true,
      notes: true,
      isPrimary: true,
    },
  },
} satisfies Prisma.BookingSelect;

type BookingRow = Prisma.BookingGetPayload<{ select: typeof bookingSelect }>;
type BookingListRow = Prisma.BookingGetPayload<{ select: typeof listSelect }>;
type RideRequestRow = Prisma.BookingGetPayload<{ select: typeof rideRequestSelect }>;

export const toBookingListItem = (row: BookingListRow): BookingListItemDto => {
  const { review, ...rest } = row;
  return {
    ...rest,
    totalFare: toNumber(rest.totalFare),
    advancePaid: toNumber(rest.advancePaid),
    balanceDue: toNumber(rest.balanceDue),
    hasReview: review != null,
  };
};

export const toRideRequestDto = (row: RideRequestRow): RideRequestDto => ({
  ...row,
  estimatedDistanceKm: toNullableNumber(row.estimatedDistanceKm),
  totalFare: toNumber(row.totalFare),
});

export const toBookingDto = (row: BookingRow): BookingDto => ({
  ...row,
  payment: row.payment ? toPaymentDto(row.payment) : null,
  review: null,
  pickupLatitude: toNullableNumber(row.pickupLatitude),
  pickupLongitude: toNullableNumber(row.pickupLongitude),
  dropLatitude: toNullableNumber(row.dropLatitude),
  dropLongitude: toNullableNumber(row.dropLongitude),
  estimatedDistanceKm: toNullableNumber(row.estimatedDistanceKm),
  actualDistanceKm: toNullableNumber(row.actualDistanceKm),
  baseFare: toNumber(row.baseFare),
  distanceFare: toNumber(row.distanceFare),
  waitingCharge: toNumber(row.waitingCharge),
  perKmRate: toNumber(row.perKmRate),
  minimumFare: toNumber(row.minimumFare),
  fareRuleId: row.fareRuleId,
  nightSurcharge: toNumber(row.nightSurcharge),
  tollCharge: toNumber(row.tollCharge),
  parkingCharge: toNumber(row.parkingCharge),
  extraCharge: toNumber(row.extraCharge),
  discountAmount: toNumber(row.discountAmount),
  taxAmount: toNumber(row.taxAmount),
  totalFare: toNumber(row.totalFare),
  advancePaid: toNumber(row.advancePaid),
  balanceDue: toNumber(row.balanceDue),
});

/** Midnight-to-midnight for a given day, in server local time. */
const dayBounds = (date: Date): { start: Date; end: Date } => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};

export class BookingRepository implements IBookingRepository {
  private buildWhere(filters?: BookingFilterParams): Prisma.BookingWhereInput {
    const where: Prisma.BookingWhereInput = {};
    const and: Prisma.BookingWhereInput[] = [];

    if (filters?.includeDeleted !== true) where.deletedAt = null;
    if (!filters) return where;

    if (filters.status) where.status = filters.status as BookingStatus;
    if (filters.customerId) where.customerId = filters.customerId;
    if (filters.tripType) where.tripType = filters.tripType as TripType;
    if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus as PaymentStatus;
    if (filters.vehicleTypeId != null) where.vehicleTypeId = filters.vehicleTypeId;
    if (filters.driverId != null) where.driverId = filters.driverId;
    if (filters.vehicleId != null) where.vehicleId = filters.vehicleId;

    // Pickup-window filters stack as separate AND clauses rather than one `pickupAt` object,
    // so "today" and an explicit range cannot silently overwrite each other.
    if (filters.pickupFrom != null) and.push({ pickupAt: { gte: new Date(filters.pickupFrom) } });
    if (filters.pickupTo != null) and.push({ pickupAt: { lte: new Date(filters.pickupTo) } });
    if (filters.upcomingOnly) and.push({ pickupAt: { gte: new Date() } });

    if (filters.todayOnly) {
      const { start, end } = dayBounds(new Date());
      and.push({ pickupAt: { gte: start, lt: end } });
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      and.push({
        OR: [
          { bookingNumber: match },
          { customerName: match },
          { customerPhone: match },
          { customerEmail: match },
          { pickupAddress: match },
          { dropAddress: match },
          { flightNumber: match },
          { driver: { name: match } },
          { vehicle: { registrationNumber: match } },
        ],
      });
    }

    if (filters.startDate != null || filters.endDate != null) {
      where.createdAt = {
        ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    if (and.length > 0) where.AND = and;
    return where;
  }

  // The dispatcher's question is "what is coming up next", so an unsorted list leads with
  // the nearest pickup rather than the newest row.
  private buildOrderBy(filters?: BookingFilterParams): Prisma.BookingOrderByWithRelationInput[] {
    const sortBy = filters?.sortBy ?? '';
    if (!SORTABLE_COLUMNS.has(sortBy)) return [{ pickupAt: 'desc' }, { id: 'desc' }];
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return [{ [sortBy]: direction }, { id: 'desc' }];
  }

  async findAll(filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.booking.findMany({
        where,
        orderBy: this.buildOrderBy(filters),
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.booking.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toBookingListItem) };
  }

  async findById(id: number, includeDeleted = false): Promise<BookingDto | null> {
    const row = await prisma.booking.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: bookingSelect,
    });
    if (!row) return null;

    // Fetched alongside rather than nested in `bookingSelect`: the review needs the
    // customer's and driver's names, and pulling those through the booking select would
    // drag two more relations into every list query that shares it.
    const review = await prisma.review.findUnique({ where: { bookingId: id }, select: reviewSelect });
    return { ...toBookingDto(row), review: review ? toReviewDto(review) : null };
  }

  /**
   * The open requests a driver may take.
   *
   * Only PENDING bookings with no driver on them: the moment one is accepted it leaves this
   * feed for everyone, which is what the unique assignment in `BookingService.accept`
   * guarantees.
   */
  async findOpenRequests(limit = 50, exceptRejectedByDriverId?: number): Promise<RideRequestDto[]> {
    const rows = await prisma.booking.findMany({
      where: {
        deletedAt: null,
        status: BookingStatus.PENDING,
        driverId: null,
        // A driver who passed on a request does not see it again; everyone else still does.
        ...(exceptRejectedByDriverId !== undefined && { rejections: { none: { driverId: exceptRejectedByDriverId } } }),
      },
      orderBy: [{ pickupAt: 'asc' }, { id: 'asc' }],
      take: limit,
      select: rideRequestSelect,
    });
    return rows.map(toRideRequestDto);
  }

  /**
   * Cancels website ride requests nobody accepted in time.
   *
   * Only the marketplace flow: a dispatcher's phone booking stays PENDING until a human
   * assigns it, however old it gets - that queue is worked by a person, not a timer. A
   * website request, by contrast, has a rider staring at a spinner, and past the cutoff the
   * kind thing is to say so and free them to book again. Scheduled-ahead rides are measured
   * from their pickup time, not their creation, so a ride booked tonight for tomorrow
   * morning survives the night.
   */
  async expireStaleRequests(cutoff: Date): Promise<number> {
    const stale = await prisma.booking.findMany({
      where: {
        deletedAt: null,
        status: BookingStatus.PENDING,
        driverId: null,
        source: BookingSource.WEBSITE,
        createdAt: { lt: cutoff },
        pickupAt: { lt: cutoff },
      },
      select: { id: true },
    });
    if (stale.length === 0) return 0;

    const reason = 'No driver accepted the request in time. Please try again.';
    const now = new Date();

    await prisma.$transaction([
      prisma.booking.updateMany({
        where: { id: { in: stale.map((row) => row.id) }, status: BookingStatus.PENDING, driverId: null },
        data: { status: BookingStatus.CANCELLED, cancelledAt: now, cancellationReason: reason },
      }),
      prisma.bookingStatusHistory.createMany({
        data: stale.map((row) => ({ bookingId: row.id, fromStatus: BookingStatus.PENDING, toStatus: BookingStatus.CANCELLED, note: reason })),
        skipDuplicates: true,
      }),
    ]);

    return stale.length;
  }

  /**
   * Records a driver passing on a request.
   *
   * `createMany` with `skipDuplicates` rather than `create`: rejecting twice is a double
   * click, not an error worth surfacing.
   */
  async rejectForDriver(bookingId: number, driverId: number, reason: string | null): Promise<void> {
    await prisma.bookingRejection.createMany({
      data: [{ bookingId, driverId, reason }],
      skipDuplicates: true,
    });
  }

  /**
   * Takes a booking for a driver, and refuses to do it twice.
   *
   * The `where` carries the state the caller believed in - still PENDING, still unassigned -
   * so two drivers racing both issue the same UPDATE and PostgreSQL serialises them: the
   * first matches a row and wins, the second matches none and gets 0 back. No row-level
   * lock, no read-then-write gap, and the loser is told cleanly rather than overwriting the
   * winner.
   */
  async claimForDriver(bookingId: number, driverId: number, vehicleId: number | null, actorUserId: string, client: Prisma.TransactionClient): Promise<number> {
    const now = new Date();
    const result = await client.booking.updateMany({
      where: { id: bookingId, status: BookingStatus.PENDING, driverId: null, deletedAt: null },
      data: {
        driverId,
        vehicleId,
        status: BookingStatus.ASSIGNED,
        acceptedAt: now,
        assignedAt: now,
        updatedById: actorUserId,
      },
    });
    return result.count;
  }

  async findByNumber(bookingNumber: string): Promise<BookingDto | null> {
    const row = await prisma.booking.findFirst({
      where: { bookingNumber, deletedAt: null },
      select: bookingSelect,
    });
    return row ? toBookingDto(row) : null;
  }

  async delete(id: number, userId: string): Promise<BookingDto> {
    const row = await prisma.booking.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: bookingSelect,
    });
    return toBookingDto(row);
  }

  async getSummary(): Promise<BookingSummaryDto> {
    const { start, end } = dayBounds(new Date());
    const live = { deletedAt: null };

    // One grouped count rather than seven round trips; the rest are genuinely different
    // predicates and have to be their own queries.
    const [byStatus, total, today, upcoming, outstanding] = await Promise.all([
      prisma.booking.groupBy({ by: ['status'], where: live, _count: { _all: true } }),
      prisma.booking.count({ where: live }),
      prisma.booking.count({ where: { ...live, pickupAt: { gte: start, lt: end } } }),
      prisma.booking.count({ where: { ...live, pickupAt: { gte: new Date() }, status: { in: ACTIVE_BOOKING_STATUSES as BookingStatus[] } } }),
      prisma.booking.aggregate({ where: { ...live, status: { not: BookingStatus.CANCELLED } }, _sum: { balanceDue: true } }),
    ]);

    const countOf = (status: BookingStatus) => byStatus.find((row) => row.status === status)?._count._all ?? 0;

    return {
      total,
      pending: countOf(BookingStatus.PENDING),
      confirmed: countOf(BookingStatus.CONFIRMED),
      assigned: countOf(BookingStatus.ASSIGNED),
      onTrip: countOf(BookingStatus.ON_TRIP),
      completed: countOf(BookingStatus.COMPLETED),
      cancelled: countOf(BookingStatus.CANCELLED),
      today,
      upcoming,
      outstandingAmount: toNumber(outstanding._sum.balanceDue),
    };
  }

  /**
   * Overlap test: an existing booking clashes when it starts before this window ends and
   * ends after this window starts. A booking with no estimated duration is treated as
   * occupying a single instant at its pickup, which is the safest reading - it is better to
   * allow an assignment the dispatcher can see than to block one on a guess.
   */
  async findClashes(query: AvailabilityQuery): Promise<BookingListItemDto[]> {
    const who: Prisma.BookingWhereInput[] = [];
    if (query.driverId != null) who.push({ driverId: query.driverId });
    if (query.vehicleId != null) who.push({ vehicleId: query.vehicleId });
    if (who.length === 0) return [];

    const rows = await prisma.booking.findMany({
      where: {
        deletedAt: null,
        status: { in: ACTIVE_BOOKING_STATUSES as BookingStatus[] },
        ...(query.exceptBookingId !== undefined && { id: { not: query.exceptBookingId } }),
        OR: who,
        pickupAt: { lt: query.to },
        // `returnAt` is only set on a round trip, so a one-way booking is compared on its
        // pickup alone. The service pads the window with the estimated duration before it
        // calls this, which is what keeps back-to-back trips from being flagged.
        AND: [{ OR: [{ returnAt: null, pickupAt: { gte: query.from } }, { returnAt: { gt: query.from } }] }],
      },
      orderBy: [{ pickupAt: 'asc' }],
      select: listSelect,
    });

    return rows.map(toBookingListItem);
  }

  /** The ride a driver is currently committed to, if any. A driver has at most one. */
  async findActiveForDriver(driverId: number): Promise<BookingDto | null> {
    const row = await prisma.booking.findFirst({
      where: {
        driverId,
        deletedAt: null,
        status: { in: [BookingStatus.ASSIGNED, BookingStatus.ARRIVED, BookingStatus.ON_TRIP] },
      },
      orderBy: [{ pickupAt: 'asc' }],
      select: bookingSelect,
    });
    return row ? toBookingDto(row) : null;
  }

  /** The ride a customer is currently waiting on or sitting in. */
  async findActiveForCustomer(customerId: string): Promise<BookingDto | null> {
    const row = await prisma.booking.findFirst({
      where: {
        customerId,
        deletedAt: null,
        status: { in: ACTIVE_BOOKING_STATUSES as BookingStatus[] },
      },
      orderBy: [{ pickupAt: 'asc' }],
      select: bookingSelect,
    });
    return row ? toBookingDto(row) : null;
  }

  /** How many rides this driver is already committed to; the eligibility check reads it. */
  async countEngagedForDriver(driverId: number, exceptBookingId?: number): Promise<number> {
    return prisma.booking.count({
      where: {
        driverId,
        deletedAt: null,
        status: { in: [BookingStatus.ASSIGNED, BookingStatus.ARRIVED, BookingStatus.ON_TRIP] },
        ...(exceptBookingId !== undefined && { id: { not: exceptBookingId } }),
      },
    });
  }

  async countForDate(date: Date): Promise<number> {
    const { start, end } = dayBounds(date);
    // Soft-deleted rows count: their booking numbers are still taken.
    return prisma.booking.count({ where: { createdAt: { gte: start, lt: end } } });
  }
}
