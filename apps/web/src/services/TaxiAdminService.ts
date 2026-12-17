import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  CreateFareRuleModel,
  CustomResponse as Response,
  AdminDashboardDto,
  DriverRatingSummaryDto,
  FareRuleDto,
  FareRuleFilterParams,
  ListResponseDto,
  PaymentFilterParams,
  PaymentListItemDto,
  PaymentSummaryDto,
  ReviewDto,
  ReviewFilterParams,
  UpdateFareRuleModel,
} from '@cms/types';
import { AxiosResponse } from 'axios';
import { injectable } from 'inversify';
import IHttpService from './interfaces/IHttpService';
import ITaxiAdminService from './interfaces/ITaxiAdminService';

@injectable()
export default class TaxiAdminService implements ITaxiAdminService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  getFareRules(params?: FareRuleFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FareRuleDto>>>> {
    return this.httpService.call().get<ListResponseDto<FareRuleDto>, AxiosResponse<Response<ListResponseDto<FareRuleDto>>>>('/fare-rules', { params });
  }

  getFareRuleById(id: number | string): Promise<AxiosResponse<Response<FareRuleDto>>> {
    return this.httpService.call().get<FareRuleDto, AxiosResponse<Response<FareRuleDto>>>(`/fare-rules/${id}`);
  }

  createFareRule(model: CreateFareRuleModel): Promise<AxiosResponse<Response<FareRuleDto>>> {
    return this.httpService.call().post<FareRuleDto, AxiosResponse<Response<FareRuleDto>>>('/fare-rules', model);
  }

  updateFareRule(id: number | string, model: UpdateFareRuleModel): Promise<AxiosResponse<Response<FareRuleDto>>> {
    return this.httpService.call().put<FareRuleDto, AxiosResponse<Response<FareRuleDto>>>(`/fare-rules/${id}`, model);
  }

  deleteFareRule(id: number | string): Promise<AxiosResponse<Response<FareRuleDto>>> {
    return this.httpService.call().delete<FareRuleDto, AxiosResponse<Response<FareRuleDto>>>(`/fare-rules/${id}`);
  }

  getPayments(params?: PaymentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<PaymentListItemDto>, AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>>('/payments', { params });
  }

  getPaymentSummary(params?: PaymentFilterParams): Promise<AxiosResponse<Response<PaymentSummaryDto>>> {
    return this.httpService.call().get<PaymentSummaryDto, AxiosResponse<Response<PaymentSummaryDto>>>('/payments/summary', { params });
  }

  /**
   * Banking a cash fare. `amount` is optional and only an administrator may send it: the
   * API ignores it from anyone else, so the figure on the receipt stays the fare that was
   * quoted rather than whatever was typed into a form.
   */
  confirmCash(bookingId: number | string, model?: { amount?: number; note?: string }): Promise<AxiosResponse<Response<PaymentListItemDto>>> {
    return this.httpService.call().post<PaymentListItemDto, AxiosResponse<Response<PaymentListItemDto>>>(`/payments/${bookingId}/confirm-cash`, model ?? {});
  }

  getReviews(params?: ReviewFilterParams): Promise<AxiosResponse<Response<ListResponseDto<ReviewDto>>>> {
    return this.httpService.call().get<ListResponseDto<ReviewDto>, AxiosResponse<Response<ListResponseDto<ReviewDto>>>>('/reviews', { params });
  }

  getDriverRatingSummary(driverId: number | string): Promise<AxiosResponse<Response<DriverRatingSummaryDto>>> {
    return this.httpService.call().get<DriverRatingSummaryDto, AxiosResponse<Response<DriverRatingSummaryDto>>>(`/reviews/driver/${driverId}/summary`);
  }

  getDashboard(): Promise<AxiosResponse<Response<AdminDashboardDto>>> {
    return this.httpService.call().get<AdminDashboardDto, AxiosResponse<Response<AdminDashboardDto>>>('/reports/dashboard');
  }
}
