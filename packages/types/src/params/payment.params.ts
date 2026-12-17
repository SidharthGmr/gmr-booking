import { PaymentMode, PaymentStatus } from "../enum/booking.enum";
import { PageFilterParams } from "./page.params";

export interface PaymentFilterParams extends PageFilterParams {
  status?: PaymentStatus | null;
  paymentMethod?: PaymentMode | null;
  driverId?: number | null;
  /**
   * Whose payments these are. Set from the session for a rider's own list, never read
   * from the query string - see PaymentService.getForCustomer.
   */
  customerId?: string | null;
  /** Collected on or after this moment. */
  collectedFrom?: Date | string | null;
  collectedTo?: Date | string | null;
}
