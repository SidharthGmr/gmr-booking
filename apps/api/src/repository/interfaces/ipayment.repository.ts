import { ListResponseDto, PaymentDto, PaymentFilterParams, PaymentListItemDto, PaymentSummaryDto } from "@cms/types";
import { PaymentMode } from "@prisma/client";

export interface IPaymentRepository {
  findAll(filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>>;
  findByBookingId(bookingId: number): Promise<PaymentDto | null>;
  /** The ledger row for a booking, created on first touch if it predates payments. */
  ensureForBooking(bookingId: number, amount: number, paymentMethod: PaymentMode): Promise<PaymentDto>;
  getSummary(filters?: PaymentFilterParams): Promise<PaymentSummaryDto>;
  /** Total cash collected across one driver's rides. */
  collectedForDriver(driverId: number): Promise<number>;
}
