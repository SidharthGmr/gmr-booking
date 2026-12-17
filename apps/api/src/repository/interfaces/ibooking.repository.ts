import { BookingDto, BookingFilterParams, BookingListItemDto, BookingSummaryDto, ListResponseDto, RideRequestDto } from "@cms/types";
import { Prisma } from "@prisma/client";

/** One side of a clash check: who is being asked to take a trip, and over what window. */
export interface AvailabilityQuery {
  driverId?: number | undefined;
  vehicleId?: number | undefined;
  from: Date;
  to: Date;
  /** The booking being assigned, so it does not clash with itself. */
  exceptBookingId?: number | undefined;
}

export interface IBookingRepository {
  findAll(filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<BookingDto | null>;
  findByNumber(bookingNumber: string): Promise<BookingDto | null>;
  delete(id: number, userId: string): Promise<BookingDto>;
  /** Counts for the dashboard strip above the list. */
  getSummary(): Promise<BookingSummaryDto>;
  /**
   * Bookings that already commit this driver or cab over the window. Non-empty means the
   * assignment would double-book them.
   */
  findClashes(query: AvailabilityQuery): Promise<BookingListItemDto[]>;
  /** How many bookings were created on this date; feeds the daily booking-number sequence. */
  countForDate(date: Date): Promise<number>;
  /** Open requests any eligible driver may take, minus the ones this driver passed on. */
  findOpenRequests(limit?: number, exceptRejectedByDriverId?: number): Promise<RideRequestDto[]>;
  /** Cancels website requests no driver accepted by the cutoff. Returns how many. */
  expireStaleRequests(cutoff: Date): Promise<number>;
  /** Records a driver passing on a request. Rejecting twice is a no-op. */
  rejectForDriver(bookingId: number, driverId: number, reason: string | null): Promise<void>;
  /**
   * Takes a booking for a driver. Returns the number of rows claimed: 1 for the driver who
   * won the race, 0 for everyone else.
   */
  claimForDriver(bookingId: number, driverId: number, vehicleId: number | null, actorUserId: string, client: Prisma.TransactionClient): Promise<number>;
  /** The ride this driver is currently committed to. */
  findActiveForDriver(driverId: number): Promise<BookingDto | null>;
  /** The ride this customer is currently waiting on or sitting in. */
  findActiveForCustomer(customerId: string): Promise<BookingDto | null>;
  /** Rides already holding this driver; non-zero means they cannot take another. */
  countEngagedForDriver(driverId: number, exceptBookingId?: number): Promise<number>;
}
