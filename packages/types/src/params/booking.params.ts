import { BookingStatus, PaymentStatus, TripType } from "../enum/booking.enum";
import { PageFilterParams } from "./page.params";

export interface BookingFilterParams extends PageFilterParams {
  /** Scopes the list to one customer's own rides. Set by the API from the session, never from the query. */
  customerId?: string | null;
  /** Omitted means every status. */
  status?: BookingStatus | null;
  tripType?: TripType | null;
  paymentStatus?: PaymentStatus | null;
  vehicleTypeId?: number | null;
  driverId?: number | null;
  vehicleId?: number | null;
  /** Narrows to bookings whose *pickup* falls in the range; `startDate`/`endDate` filter on creation. */
  pickupFrom?: Date | string | null;
  pickupTo?: Date | string | null;
  /** Only bookings whose pickup is still ahead of now - the dispatcher's default view. */
  upcomingOnly?: boolean;
  /** Only bookings picking up today. */
  todayOnly?: boolean;
  /** Include soft-deleted rows. Off by default. */
  includeDeleted?: boolean;
}
