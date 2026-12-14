import { PaymentMethod, PaymentStatus } from '../enums';
import { IContact, ISODateString } from './user.model';

export interface IPaymentBooking {
  id: string;
  bookingNumber: string;
  pickupAddress: string;
  dropoffAddress: string;
  completedAt: ISODateString | null;
  customer: IContact;
  driver: IContact | null;
}

export interface IPayment {
  id: string;
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef: string | null;
  paidAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  booking?: IPaymentBooking;
}
