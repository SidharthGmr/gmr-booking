import { Payment } from '@prisma/client';
import { IPayment } from '@taxi/shared';
import { PaymentWithRelations } from '../database/prisma.includes';
import { toIso, toIsoOrNull, toNumber } from '../utils/serialize';
import { toContactModel } from './user.mapper';

export const toPaymentModel = (payment: Payment): IPayment => ({
  id: payment.id,
  bookingId: payment.bookingId,
  amount: toNumber(payment.amount),
  method: payment.method,
  status: payment.status,
  transactionRef: payment.transactionRef,
  paidAt: toIsoOrNull(payment.paidAt),
  createdAt: toIso(payment.createdAt),
  updatedAt: toIso(payment.updatedAt),
});

export const toPaymentWithBookingModel = (payment: PaymentWithRelations): IPayment => ({
  ...toPaymentModel(payment),
  booking: {
    id: payment.booking.id,
    bookingNumber: payment.booking.bookingNumber,
    pickupAddress: payment.booking.pickupLocation.address,
    dropoffAddress: payment.booking.dropoffLocation.address,
    completedAt: toIsoOrNull(payment.booking.completedAt),
    customer: toContactModel(payment.booking.customer),
    driver: payment.booking.driver ? toContactModel(payment.booking.driver.user) : null,
  },
});
