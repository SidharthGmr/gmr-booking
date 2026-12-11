import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IBookingService from './interfaces/IBookingService';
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

@injectable()
export default class BookingService implements IBookingService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreateBookingModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().post<BookingDto, AxiosResponse<Response<BookingDto>>>('/bookings', model);
  }

  getAll(params?: BookingFilterParams): Promise<AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<BookingListItemDto>, AxiosResponse<Response<ListResponseDto<BookingListItemDto>>>>('/bookings', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().get<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/${id}`);
  }

  getByNumber(bookingNumber: string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().get<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/number/${bookingNumber}`);
  }

  update(id: number | string, model: UpdateBookingModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().put<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().delete<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/${id}`);
  }

  assign(id: number | string, model: AssignBookingModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().put<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/${id}/assign`, model);
  }

  changeStatus(id: number | string, model: UpdateBookingStatusModel): Promise<AxiosResponse<Response<BookingDto>>> {
    return this.httpService.call().put<BookingDto, AxiosResponse<Response<BookingDto>>>(`/bookings/${id}/status`, model);
  }

  getSummary(): Promise<AxiosResponse<Response<BookingSummaryDto>>> {
    return this.httpService.call().get<BookingSummaryDto, AxiosResponse<Response<BookingSummaryDto>>>('/bookings/summary');
  }

  quoteFare(model: FareQuoteModel): Promise<AxiosResponse<Response<FareQuoteDto>>> {
    return this.httpService.call().post<FareQuoteDto, AxiosResponse<Response<FareQuoteDto>>>('/bookings/quote', model);
  }
}
