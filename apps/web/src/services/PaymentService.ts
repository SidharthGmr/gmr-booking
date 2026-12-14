import type {
  ApiResponse,
  IPayment,
  PaginatedData,
  PaymentListParams,
  UpdatePaymentStatusDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IHttpService from './interfaces/IHttpService';
import type IPaymentService from './interfaces/IPaymentService';

@injectable()
export default class PaymentService implements IPaymentService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async listMine(params: PaymentListParams): Promise<PaginatedData<IPayment>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IPayment>>>('/payments/mine', { params: cleanParams(params) });
    return data.data;
  }

  async listAll(params: PaymentListParams): Promise<PaginatedData<IPayment>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IPayment>>>('/payments', { params: cleanParams(params) });
    return data.data;
  }

  async updateStatus(id: string, dto: UpdatePaymentStatusDto): Promise<IPayment> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IPayment>>(`/payments/${id}/status`, dto);
    return data.data;
  }
}
