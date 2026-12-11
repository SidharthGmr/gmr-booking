import { PaymentMode } from "../enum/booking.enum";

/**
 * Records cash taken for a completed ride.
 *
 * `amount` is optional and advisory: the server settles on the booking's balance unless an
 * admin deliberately overrides it, so a driver cannot write their own total.
 */
export interface ConfirmCashPaymentModel {
  amount?: number | null;
  paymentMethod?: PaymentMode;
  notes?: string | null;
}
