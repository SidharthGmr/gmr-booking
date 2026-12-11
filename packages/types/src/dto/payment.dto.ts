import { PaymentMode, PaymentStatus } from "../enum/booking.enum";

/**
 * The money owed and collected for one trip.
 *
 * One row per booking, so a second cash collection is refused by the database rather than
 * by a check somebody might forget.
 */
export interface PaymentDto {
  id: number;
  bookingId: number;
  bookingNumber: string;
  amount: number;
  paymentMethod: PaymentMode;
  status: PaymentStatus;
  /** When the cash was confirmed in hand. Null until then. */
  collectedAt: Date | string | null;
  collectedById: string | null;
  notes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** The payments table row: the booking's own details come along so the list needs no join. */
export interface PaymentListItemDto extends PaymentDto {
  customerName: string;
  customerPhone: string;
  driverName: string | null;
  pickupAt: Date | string;
}

/** The totals the admin payments screen shows above the table. */
export interface PaymentSummaryDto {
  totalCollected: number;
  totalOutstanding: number;
  paidCount: number;
  unpaidCount: number;
}
