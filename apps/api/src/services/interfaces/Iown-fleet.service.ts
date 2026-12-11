import {
  CreateFleetBookingModel,
  CreateFleetCarModel,
  CreateFleetDriverModel,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetBookingFilterParams,
  FleetCarDto,
  FleetCarFilterParams,
  FleetDriverDto,
  FleetDriverFilterParams,
  FleetScheduleRowDto,
  FleetTripLinkDto,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetBookingModel,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
  type FleetBookingStatus,
  type FleetTripAction,
} from "@cms/types";

/** The company's own fleet: its cars, its employed drivers and the rentals it sells. */
export interface IOwnFleetService {
  getCars(filters?: FleetCarFilterParams): Promise<ListResponseDto<FleetCarDto>>;
  getCarById(id: number): Promise<FleetCarDto>;
  createCar(model: CreateFleetCarModel, actorUserId: string | null): Promise<FleetCarDto>;
  updateCar(id: number, model: UpdateFleetCarModel, actorUserId: string | null): Promise<FleetCarDto>;
  /** Refused once the car has booking history; deactivate it instead. */
  deleteCar(id: number, actorUserId: string | null): Promise<FleetCarDto>;

  getDrivers(filters?: FleetDriverFilterParams): Promise<ListResponseDto<FleetDriverDto>>;
  getDriverById(id: number): Promise<FleetDriverDto>;
  createDriver(model: CreateFleetDriverModel, actorUserId: string | null): Promise<FleetDriverDto>;
  updateDriver(id: number, model: UpdateFleetDriverModel, actorUserId: string | null): Promise<FleetDriverDto>;
  deleteDriver(id: number, actorUserId: string | null): Promise<FleetDriverDto>;

  getBookings(filters?: FleetBookingFilterParams): Promise<ListResponseDto<FleetBookingDto>>;
  getBookingById(id: number): Promise<FleetBookingDto>;
  /** Books a car at the counter. The clash check runs under a row lock. */
  createBooking(model: CreateFleetBookingModel, actorUserId: string | null): Promise<FleetBookingDto>;
  /** Confirmed bookings only; re-runs the clash check when the booking moves in time. */
  updateBooking(id: number, model: UpdateFleetBookingModel, actorUserId: string | null): Promise<FleetBookingDto>;
  setBookingStatus(id: number, status: FleetBookingStatus, reason: string | null, actorUserId: string | null): Promise<FleetBookingDto>;

  /** One row per car for a day, with the blocks already resolved. */
  getSchedule(date: string): Promise<FleetScheduleRowDto[]>;
  getAvailability(date: string, isFullDay: boolean, startTime?: string | null, endTime?: string | null): Promise<FleetAvailabilityDto[]>;

  getReturningEmpty(): Promise<ReturningEmptyDto[]>;
  markBackAtBase(bookingId: number, actorUserId: string | null): Promise<FleetBookingDto>;
  /** The booking form's starting values for the drive home. Saves nothing. */
  getReturnLegDraft(bookingId: number): Promise<CreateFleetBookingModel>;

  /** The trip as a driver's phone sees it. Carries no price and no internal notes. */
  getTripByToken(token: string): Promise<FleetTripLinkDto>;
  applyTripAction(token: string, action: FleetTripAction): Promise<FleetTripLinkDto>;
  /** Issues a new link, which immediately kills the old one. */
  rotateTripToken(bookingId: number, actorUserId: string | null): Promise<FleetBookingDto>;
}
