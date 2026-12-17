import { ConfirmCashPaymentModel, ListResponseDto, PaymentDto, PaymentFilterParams, PaymentListItemDto, PaymentSummaryDto } from "@cms/types";

export interface IPaymentService {
  getAll(filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>>;
  getSummary(filters?: PaymentFilterParams): Promise<PaymentSummaryDto>;
  /** One rider's own receipts; the scope is taken from the session, never from the query. */
  getForCustomer(customerUserId: string, filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>>;
  /** The ledger row for a booking, created on first read if the booking predates payments. */
  getForBooking(bookingId: number): Promise<PaymentDto>;
  /** The same, but refused unless the caller is the ride's rider, its driver, or an admin. */
  getForBookingAs(bookingId: number, actorUserId: string, isAdmin: boolean): Promise<PaymentDto>;
  /** Records cash for a completed ride. Refused on a ride that is already paid. */
  confirmCash(bookingId: number, model: ConfirmCashPaymentModel, actorUserId: string, isAdmin: boolean): Promise<PaymentDto>;
}
