import { PaymentMode, PaymentStatus } from "../enum/booking.enum";
import { PageFilterParams } from "./page.params";

export interface PaymentFilterParams extends PageFilterParams {
  status?: PaymentStatus | null;
  paymentMethod?: PaymentMode | null;
  driverId?: number | null;
  /** Collected on or after this moment. */
  collectedFrom?: Date | string | null;
  collectedTo?: Date | string | null;
}
