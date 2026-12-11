import { AxiosResponse } from 'axios';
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

/** The rider's side of the marketplace: quotes, their own rides, cancelling and rating. */
export default interface IRideService {
  estimate(model: FareEstimateModel): Promise<AxiosResponse<Response<FareEstimateDto>>>;
  book(model: CreateRideBookingModel): Promise<AxiosResponse<Response<BookingDto>>>;
  /** The ride the rider is on or waiting for; `data` is null when there is none. */
  getActive(): Promise<AxiosResponse<Response<BookingDto | null>>>;
  getMine(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<BookingDto>>>;
  cancel(id: number | string, model: CancelBookingModel): Promise<AxiosResponse<Response<BookingDto>>>;
  review(model: CreateReviewModel): Promise<AxiosResponse<Response<ReviewDto>>>;
  getMyPayments(params?: PaymentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>>;
  getDashboard(): Promise<AxiosResponse<Response<CustomerDashboardDto>>>;
}
