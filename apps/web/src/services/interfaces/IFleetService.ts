import {
  CreateFleetBookingModel,
  CreateFleetCarModel,
  CreateFleetDriverModel,
  CustomResponse as Response,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetBookingFilterParams,
  FleetBookingStatus,
  FleetCarDto,
  FleetCarFilterParams,
  FleetDriverDto,
  FleetDriverFilterParams,
  FleetScheduleRowDto,
  FleetTripAction,
  FleetTripLinkDto,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetBookingModel,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
} from '@cms/types';
import { AxiosResponse } from 'axios';

/** The company's own cars: the counter-rental side of the business, not the marketplace. */
export default interface IFleetService {
  getCars(params?: FleetCarFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetCarDto>>>>;
  createCar(model: CreateFleetCarModel): Promise<AxiosResponse<Response<FleetCarDto>>>;
  updateCar(id: number, model: UpdateFleetCarModel): Promise<AxiosResponse<Response<FleetCarDto>>>;
  deleteCar(id: number): Promise<AxiosResponse<Response<FleetCarDto>>>;

  getDrivers(params?: FleetDriverFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetDriverDto>>>>;
  createDriver(model: CreateFleetDriverModel): Promise<AxiosResponse<Response<FleetDriverDto>>>;
  updateDriver(id: number, model: UpdateFleetDriverModel): Promise<AxiosResponse<Response<FleetDriverDto>>>;
  deleteDriver(id: number): Promise<AxiosResponse<Response<FleetDriverDto>>>;

  getBookings(params?: FleetBookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetBookingDto>>>>;
  getBookingById(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>>;
  createBooking(model: CreateFleetBookingModel): Promise<AxiosResponse<Response<FleetBookingDto>>>;
  updateBooking(id: number, model: UpdateFleetBookingModel): Promise<AxiosResponse<Response<FleetBookingDto>>>;
  setBookingStatus(id: number, status: FleetBookingStatus, cancellationReason?: string): Promise<AxiosResponse<Response<FleetBookingDto>>>;
  rotateTripToken(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>>;

  getSchedule(date: string): Promise<AxiosResponse<Response<FleetScheduleRowDto[]>>>;
  getAvailability(query: { date: string; isFullDay?: boolean; startTime?: string; endTime?: string }): Promise<AxiosResponse<Response<FleetAvailabilityDto[]>>>;

  getReturningEmpty(): Promise<AxiosResponse<Response<ReturningEmptyDto[]>>>;
  markBackAtBase(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>>;
  getReturnLegDraft(id: number): Promise<AxiosResponse<Response<CreateFleetBookingModel>>>;

  /**
   * The driver's own page. Unauthenticated by design: the token is the credential, so
   * these two calls deliberately do not go through the signed-in session.
   */
  getTrip(token: string): Promise<AxiosResponse<Response<FleetTripLinkDto>>>;
  applyTripAction(token: string, action: FleetTripAction): Promise<AxiosResponse<Response<FleetTripLinkDto>>>;
}
