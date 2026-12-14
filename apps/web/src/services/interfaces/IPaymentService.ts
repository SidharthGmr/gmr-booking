import type {
  IPayment,
  PaginatedData,
  PaymentListParams,
  UpdatePaymentStatusDto,
} from '@taxi/shared';

export default interface IPaymentService {
  listMine(params: PaymentListParams): Promise<PaginatedData<IPayment>>;
  listAll(params: PaymentListParams): Promise<PaginatedData<IPayment>>;
  updateStatus(id: string, dto: UpdatePaymentStatusDto): Promise<IPayment>;
}
