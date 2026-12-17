import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  CustomerDashboardDto,
  CancelBookingModel,
  CreateReviewModel,
  CreateRideBookingModel,
  CustomResponse as Response,
  FareEstimateDto,
  FareEstimateModel,
  ListResponseDto,
  PaymentFilterParams,
  PaymentListItemDto,
  ReviewDto,
} from '@cms/types';
import { AxiosResponse } from 'axios';
import IHttpService from './interfaces/IHttpService';
import IRideService from './interfaces/IRideService';
import { injectable } from 'inversify';

/**
 * Note what is absent from every call below: no customer id, no fare, no status.
 * The rider is whoever the bearer token says they are and the price is the server's,
 * so there is nothing here a browser could tamper with to ride cheaply or as someone else.
 */
@injectable()
export default class RideService implements IRideService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  estimate(model: FareEstimateModel): Promise<AxiosResponse<Response<FareEstimateDto>>> {
    return this.httpService.call().post<FareEstimateDto, AxiosResponse<Response<FareEstimateDto>>>('/rides/estimate', model);
  }

  book(model: CreateRideBookingModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().post<BookingDto, AxiosResponse<Response<BookingDto>>>('/rides', model);
  }

  getActive(): Promise<AxiosResponse<Response<BookingDto | null>>> {
    return this.httpService.call().get<BookingDto | null, AxiosResponse<Response<BookingDto | null>>>('/rides/active');
  }

  getMine(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<BookingListItemDto>, AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>('/rides', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().get<BookingDto, AxiosResponse<Response<BookingDto>>>(`/rides/${id}`);
  }

  cancel(id: number | string, model: CancelBookingModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().patch<BookingDto, AxiosResponse<Response<BookingDto>>>(`/rides/${id}/cancel`, model);
  }

  review(model: CreateReviewModel): Promise<AxiosResponse<Response<ReviewDto>>> {
    return this.httpService.call().post<ReviewDto, AxiosResponse<Response<ReviewDto>>>('/reviews', model);
  }

  /** The rider's own receipts. The API scopes the list to the caller; there is no id to pass. */
  getMyPayments(params?: PaymentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<PaymentListItemDto>, AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>>('/rides/payments', { params });
  }

  getDashboard(): Promise<AxiosResponse<Response<CustomerDashboardDto>>> {
    return this.httpService.call().get<CustomerDashboardDto, AxiosResponse<Response<CustomerDashboardDto>>>('/rides/dashboard');
  }
}
