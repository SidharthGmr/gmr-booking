import { AxiosResponse } from 'axios';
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

/** The back-office side of the taxi business: pricing, takings and feedback. */
export default interface ITaxiAdminService {
  getFareRules(params?: FareRuleFilterParams): Promise<AxiosResponse<Response<ListResponseDto<FareRuleDto>>>>;
  getFareRuleById(id: number | string): Promise<AxiosResponse<Response<FareRuleDto>>>;
  createFareRule(model: CreateFareRuleModel): Promise<AxiosResponse<Response<FareRuleDto>>>;
  updateFareRule(id: number | string, model: UpdateFareRuleModel): Promise<AxiosResponse<Response<FareRuleDto>>>;
  deleteFareRule(id: number | string): Promise<AxiosResponse<Response<FareRuleDto>>>;

  getPayments(params?: PaymentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PaymentListItemDto>>>>;
  getPaymentSummary(params?: PaymentFilterParams): Promise<AxiosResponse<Response<PaymentSummaryDto>>>;
  confirmCash(bookingId: number | string, model?: { amount?: number; note?: string }): Promise<AxiosResponse<Response<PaymentListItemDto>>>;

  getReviews(params?: ReviewFilterParams): Promise<AxiosResponse<Response<ListResponseDto<ReviewDto>>>>;
  getDriverRatingSummary(driverId: number | string): Promise<AxiosResponse<Response<DriverRatingSummaryDto>>>;

  getDashboard(): Promise<AxiosResponse<Response<AdminDashboardDto>>>;
}
