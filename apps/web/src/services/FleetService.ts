import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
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
import { injectable } from 'inversify';
import IFleetService from './interfaces/IFleetService';
import IHttpService from './interfaces/IHttpService';

@injectable()
export default class FleetService implements IFleetService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  getCars(params?: FleetCarFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetCarDto>>>> {
    return this.httpService.call().get<ListResponseDto<FleetCarDto>, AxiosResponse<Response<ListResponseDto<FleetCarDto>>>>('/fleet/cars', { params });
  }

  createCar(model: CreateFleetCarModel): Promise<AxiosResponse<Response<FleetCarDto>>> {
    return this.httpService.call().post<FleetCarDto, AxiosResponse<Response<FleetCarDto>>>('/fleet/cars', model);
  }

  updateCar(id: number, model: UpdateFleetCarModel): Promise<AxiosResponse<Response<FleetCarDto>>> {
    return this.httpService.call().patch<FleetCarDto, AxiosResponse<Response<FleetCarDto>>>(`/fleet/cars/${id}`, model);
  }

  deleteCar(id: number): Promise<AxiosResponse<Response<FleetCarDto>>> {
    return this.httpService.call().delete<FleetCarDto, AxiosResponse<Response<FleetCarDto>>>(`/fleet/cars/${id}`);
  }

  getDrivers(params?: FleetDriverFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetDriverDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<FleetDriverDto>, AxiosResponse<Response<ListResponseDto<FleetDriverDto>>>>('/fleet/drivers', { params });
  }

  createDriver(model: CreateFleetDriverModel): Promise<AxiosResponse<Response<FleetDriverDto>>> {
    return this.httpService.call().post<FleetDriverDto, AxiosResponse<Response<FleetDriverDto>>>('/fleet/drivers', model);
  }

  updateDriver(id: number, model: UpdateFleetDriverModel): Promise<AxiosResponse<Response<FleetDriverDto>>> {
    return this.httpService.call().patch<FleetDriverDto, AxiosResponse<Response<FleetDriverDto>>>(`/fleet/drivers/${id}`, model);
  }

  deleteDriver(id: number): Promise<AxiosResponse<Response<FleetDriverDto>>> {
    return this.httpService.call().delete<FleetDriverDto, AxiosResponse<Response<FleetDriverDto>>>(`/fleet/drivers/${id}`);
  }

  getBookings(params?: FleetBookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FleetBookingDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<FleetBookingDto>, AxiosResponse<Response<ListResponseDto<FleetBookingDto>>>>('/fleet/bookings', { params });
  }

  getBookingById(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService.call().get<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>(`/fleet/bookings/${id}`);
  }

  createBooking(model: CreateFleetBookingModel): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService.call().post<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>('/fleet/bookings', model);
  }

  updateBooking(id: number, model: UpdateFleetBookingModel): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService.call().patch<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>(`/fleet/bookings/${id}`, model);
  }

  setBookingStatus(id: number, status: FleetBookingStatus, cancellationReason?: string): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService
      .call()
      .patch<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>(`/fleet/bookings/${id}/status`, { status, cancellationReason });
  }

  rotateTripToken(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService.call().post<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>(`/fleet/bookings/${id}/trip-link`, {});
  }

  getSchedule(date: string): Promise<AxiosResponse<Response<FleetScheduleRowDto[]>>> {
    return this.httpService.call().get<FleetScheduleRowDto[], AxiosResponse<Response<FleetScheduleRowDto[]>>>('/fleet/schedule', { params: { date } });
  }

  getAvailability(query: { date: string; isFullDay?: boolean; startTime?: string; endTime?: string }): Promise<
    AxiosResponse<Response<FleetAvailabilityDto[]>>
  > {
    return this.httpService.call().get<FleetAvailabilityDto[], AxiosResponse<Response<FleetAvailabilityDto[]>>>('/fleet/availability', { params: query });
  }

  getReturningEmpty(): Promise<AxiosResponse<Response<ReturningEmptyDto[]>>> {
    return this.httpService.call().get<ReturningEmptyDto[], AxiosResponse<Response<ReturningEmptyDto[]>>>('/fleet/returning-empty');
  }

  markBackAtBase(id: number): Promise<AxiosResponse<Response<FleetBookingDto>>> {
    return this.httpService.call().post<FleetBookingDto, AxiosResponse<Response<FleetBookingDto>>>(`/fleet/bookings/${id}/back-at-base`, {});
  }

  getReturnLegDraft(id: number): Promise<AxiosResponse<Response<CreateFleetBookingModel>>> {
    return this.httpService.call().get<CreateFleetBookingModel, AxiosResponse<Response<CreateFleetBookingModel>>>(`/fleet/bookings/${id}/return-leg`);
  }

  /*
   * The two trip-link calls below still go through HttpService, which attaches a bearer
   * token when the browser happens to have one. The API ignores it on these routes: the
   * token in the path is what identifies the trip, and a driver opening the link on their
   * own phone has no session at all.
   */
  getTrip(token: string): Promise<AxiosResponse<Response<FleetTripLinkDto>>> {
    return this.httpService.call().get<FleetTripLinkDto, AxiosResponse<Response<FleetTripLinkDto>>>(`/trip/${encodeURIComponent(token)}`);
  }

  applyTripAction(token: string, action: FleetTripAction): Promise<AxiosResponse<Response<FleetTripLinkDto>>> {
    return this.httpService.call().post<FleetTripLinkDto, AxiosResponse<Response<FleetTripLinkDto>>>(`/trip/${encodeURIComponent(token)}/action`, { action });
  }
}
