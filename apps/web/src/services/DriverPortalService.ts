import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  CustomResponse as Response,
  DriverAvailabilityDto,
  DriverDto,
  DriverProfileDto,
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
import { AxiosResponse } from 'axios';
import { injectable } from 'inversify';
import IDriverPortalService from './interfaces/IDriverPortalService';
import IHttpService from './interfaces/IHttpService';

@injectable()
export default class DriverPortalService implements IDriverPortalService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  getProfile(): Promise<AxiosResponse<Response<DriverProfileDto>>> {
    return this.httpService.call().get<DriverProfileDto, AxiosResponse<Response<DriverProfileDto>>>('/driver/profile');
  }

  updateProfile(model: UpdateDriverProfileModel): Promise<AxiosResponse<Response<DriverDto>>> {
    return this.httpService.call().patch<DriverDto, AxiosResponse<Response<DriverDto>>>('/driver/profile', model);
  }

  getAvailability(): Promise<AxiosResponse<Response<DriverAvailabilityDto>>> {
    return this.httpService.call().get<DriverAvailabilityDto, AxiosResponse<Response<DriverAvailabilityDto>>>('/driver/availability');
  }

  setAvailability(model: UpdateDriverAvailabilityModel): Promise<AxiosResponse<Response<DriverAvailabilityDto>>> {
    return this.httpService.call().patch<DriverAvailabilityDto, AxiosResponse<Response<DriverAvailabilityDto>>>('/driver/availability', model);
  }

  getRequests(): Promise<AxiosResponse<Response<BookingListItemDto[]>>> {
    return this.httpService.call().get<BookingListItemDto[], AxiosResponse<Response<BookingListItemDto[]>>>('/driver/requests');
  }

  acceptRequest(bookingId: number | string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().post<BookingDto, AxiosResponse<Response<BookingDto>>>(`/driver/requests/${bookingId}/accept`, {});
  }

  rejectRequest(bookingId: number | string): Promise<AxiosResponse<Response<null>>> {
    return this.httpService.call().post<null, AxiosResponse<Response<null>>>(`/driver/requests/${bookingId}/reject`, {});
  }

  getActiveRide(): Promise<AxiosResponse<Response<BookingDto | null>>> {
    return this.httpService.call().get<BookingDto | null, AxiosResponse<Response<BookingDto | null>>>('/driver/rides/active');
  }

  getRides(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<BookingListItemDto>, AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>('/driver/rides', { params });
  }

  updateRideStatus(bookingId: number | string, model: UpdateRideStatusModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().patch<BookingDto, AxiosResponse<Response<BookingDto>>>(`/driver/rides/${bookingId}/status`, model);
  }

  collectCash(bookingId: number | string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().post<BookingDto, AxiosResponse<Response<BookingDto>>>(`/driver/rides/${bookingId}/collect-cash`, {});
  }

  getReviews(): Promise<AxiosResponse<Response<ListResponseDto<ReviewDto>>>> {
    return this.httpService.call().get<ListResponseDto<ReviewDto>, AxiosResponse<Response<ListResponseDto<ReviewDto>>>>('/driver/reviews');
  }

  getVehicleTypes(): Promise<AxiosResponse<Response<VehicleTypeListItemDto[]>>> {
    return this.httpService.call().get<VehicleTypeListItemDto[], AxiosResponse<Response<VehicleTypeListItemDto[]>>>('/driver/vehicle-types');
  }

  getVehicles(): Promise<AxiosResponse<Response<VehicleDto[]>>> {
    return this.httpService.call().get<VehicleDto[], AxiosResponse<Response<VehicleDto[]>>>('/driver/vehicles');
  }

  addVehicle(model: DriverVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().post<VehicleDto, AxiosResponse<Response<VehicleDto>>>('/driver/vehicles', model);
  }

  updateVehicle(vehicleId: number | string, model: UpdateDriverVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().patch<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/driver/vehicles/${vehicleId}`, model);
  }

  activateVehicle(vehicleId: number | string): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().post<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/driver/vehicles/${vehicleId}/activate`, {});
  }

  removeVehicle(vehicleId: number | string): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().delete<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/driver/vehicles/${vehicleId}`);
  }
}
