import { AxiosResponse } from 'axios';
import {
  AssignBookingModel,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingSummaryDto,
  CreateBookingModel,
  CustomResponse as Response,
  FareQuoteDto,
  FareQuoteModel,
  ListResponseDto,
  UpdateBookingModel,
  UpdateBookingStatusModel,
} from '@cms/types';

export default interface IBookingService {
  create(model: CreateBookingModel): Promise<AxiosResponse<Response<BookingDto>>>;
  getAll(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<BookingDto>>>;
  /** Look a booking up by the number a caller quotes over the phone. */
  getByNumber(bookingNumber: string): Promise<AxiosResponse<Response<BookingDto>>>;
  update(id: number | string, model: UpdateBookingModel): Promise<AxiosResponse<Response<BookingDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<BookingDto>>>;

  assign(id: number | string, model: AssignBookingModel): Promise<AxiosResponse<Response<BookingDto>>>;
  changeStatus(id: number | string, model: UpdateBookingStatusModel): Promise<AxiosResponse<Response<BookingDto>>>;

  getSummary(): Promise<AxiosResponse<Response<BookingSummaryDto>>>;
  /** Server-side fare quote, shown in the form before anything is saved. */
  quoteFare(model: FareQuoteModel): Promise<AxiosResponse<Response<FareQuoteDto>>>;
}
