import {
  AssignBookingModel,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingSummaryDto,
  CancelBookingModel,
  CreateBookingModel,
  CreateRideBookingModel,
  FareEstimateDto,
  FareEstimateModel,
  FareQuoteDto,
  FareQuoteModel,
  ListResponseDto,
  RideRequestDto,
  UpdateBookingModel,
  UpdateBookingStatusModel,
  UpdateRideStatusModel,
} from "@cms/types";

/** Who the signed-in customer is, as the ride-booking path needs them. */
export interface BookingCustomer {
  userId: string;
  name: string;
  phone: string | null;
  email: string | null;
}

export interface IBookingService {
  create(model: CreateBookingModel, actorUserId: string): Promise<BookingDto>;
  getAll(filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>>;
  getById(id: number): Promise<BookingDto>;
  getByNumber(bookingNumber: string): Promise<BookingDto>;
  update(id: number, model: UpdateBookingModel, actorUserId: string): Promise<BookingDto>;
  /** Soft delete, so a booking removed by mistake can be brought back. */
  delete(id: number, actorUserId: string): Promise<BookingDto>;

  /** Hands the booking to a driver and a cab, and moves it to ASSIGNED. */
  assign(id: number, model: AssignBookingModel, actorUserId: string): Promise<BookingDto>;
  /** Walks the booking along its lifecycle; an illegal move is rejected. */
  changeStatus(id: number, model: UpdateBookingStatusModel, actorUserId: string): Promise<BookingDto>;

  getSummary(): Promise<BookingSummaryDto>;
  /** What a trip would cost, before anything is saved. */
  quoteFare(model: FareQuoteModel): Promise<FareQuoteDto>;

  /* ------------------------------------------------------------- customer */

  /** Every published cab class, priced for one pair of coordinates. */
  estimate(model: FareEstimateModel): Promise<FareEstimateDto>;
  /** A customer booking their own ride. The fare is the server's, never the request's. */
  createRide(model: CreateRideBookingModel, customer: BookingCustomer): Promise<BookingDto>;
  /** One customer's own rides; the scope comes from the session. */
  getForCustomer(customerUserId: string, filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>>;
  getActiveForCustomer(customerUserId: string): Promise<BookingDto | null>;
  /** Reads one booking, refusing anyone it does not belong to. */
  getByIdForActor(id: number, actorUserId: string, isAdmin: boolean): Promise<BookingDto>;
  /** A customer calling off their own ride, up to the moment the meter starts. */
  cancelOwnBooking(id: number, model: CancelBookingModel, customerUserId: string): Promise<BookingDto>;

  /* --------------------------------------------------------------- driver */

  /** The open requests this driver may take, minus the ones they passed on. */
  getOpenRequests(driverUserId: string): Promise<RideRequestDto[]>;
  /** Takes a ride. The first commit wins; everyone else gets a conflict. */
  acceptRide(bookingId: number, driverUserId: string): Promise<BookingDto>;
  /** Passes on a ride. It leaves this driver's feed and stays open to everyone else. */
  rejectRide(bookingId: number, driverUserId: string, reason?: string | null): Promise<void>;
  getActiveForDriver(driverUserId: string): Promise<BookingDto | null>;
  getForDriver(driverUserId: string, filters?: BookingFilterParams): Promise<ListResponseDto<BookingListItemDto>>;
  /** ARRIVED, then ON_TRIP, then COMPLETED - and only on this driver's own ride. */
  updateRideStatus(bookingId: number, model: UpdateRideStatusModel, driverUserId: string): Promise<BookingDto>;
}
