import { PaymentStatus } from '../enums';

export interface UpdatePaymentStatusDto {
  status: PaymentStatus;
  transactionRef?: string;
}
