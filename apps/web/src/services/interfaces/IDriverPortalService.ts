import { AxiosResponse } from 'axios';
import {
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  CustomResponse as Response,
  DriverAvailabilityDto,
  DriverDto,
  DriverVehicleModel,
  ListResponseDto,
  ReviewDto,
  UpdateDriverAvailabilityModel,
  UpdateDriverProfileModel,
  UpdateDriverVehicleModel,
  UpdateRideStatusModel,
  VehicleDto,
  VehicleTypeListItemDto,
} from '@cms/types';

/**
 * The driver's own portal.
 *
 * Every path is `/driver/*` and every one resolves the driver from the token: a driver
 * cannot read or move another driver's work by changing an id in the URL.
 */
export default interface IDriverPortalService {
  getProfile(): Promise<AxiosResponse<Response<DriverDto>>>;
  updateProfile(model: UpdateDriverProfileModel): Promise<AxiosResponse<Response<DriverDto>>>;
  getAvailability(): Promise<AxiosResponse<Response<DriverAvailabilityDto>>>;
  setAvailability(model: UpdateDriverAvailabilityModel): Promise<AxiosResponse<Response<DriverAvailabilityDto>>>;

  /** Open ride requests this driver may take. */
  getRequests(): Promise<AxiosResponse<Response<BookingListItemDto[]>>>;
  acceptRequest(bookingId: number | string): Promise<AxiosResponse<Response<BookingDto>>>;
  rejectRequest(bookingId: number | string): Promise<AxiosResponse<Response<null>>>;

  getActiveRide(): Promise<AxiosResponse<Response<BookingDto | null>>>;
  getRides(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>;
  updateRideStatus(bookingId: number | string, model: UpdateRideStatusModel): Promise<AxiosResponse<Response<BookingDto>>>;
  collectCash(bookingId: number | string): Promise<AxiosResponse<Response<BookingDto>>>;

  getReviews(): Promise<AxiosResponse<Response<ListResponseDto<ReviewDto>>>>;

  /** Published cab classes, for the "file my cab under" picker. */
  getVehicleTypes(): Promise<AxiosResponse<Response<VehicleTypeListItemDto[]>>>;
  getVehicles(): Promise<AxiosResponse<Response<VehicleDto[]>>>;
  addVehicle(model: DriverVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>>;
  updateVehicle(vehicleId: number | string, model: UpdateDriverVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>>;
  activateVehicle(vehicleId: number | string): Promise<AxiosResponse<Response<VehicleDto>>>;
  removeVehicle(vehicleId: number | string): Promise<AxiosResponse<Response<VehicleDto>>>;
}
