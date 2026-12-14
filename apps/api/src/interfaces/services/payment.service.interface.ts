import {
  IPayment,
  PaginatedData,
  PaymentListParams,
  UpdatePaymentStatusDto,
} from '@taxi/shared';
import { AuthUser } from '../common/auth-user.interface';

export interface IPaymentService {
  listMine(actor: AuthUser, params: PaymentListParams): Promise<PaginatedData<IPayment>>;
  listAll(params: PaymentListParams): Promise<PaginatedData<IPayment>>;
  updateStatus(actor: AuthUser, id: string, dto: UpdatePaymentStatusDto): Promise<IPayment>;
}
