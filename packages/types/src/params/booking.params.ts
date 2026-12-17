import { BookingStatus, PaymentStatus, TripType } from "../enum/booking.enum";
import { PageFilterParams } from "./page.params";

export interface BookingFilterParams extends PageFilterParams {
  customerId?: string | null;
  status?: BookingStatus | null;
  tripType?: TripType | null;
  paymentStatus?: PaymentStatus | null;
  vehicleTypeId?: number | null;
  driverId?: number | null;
  vehicleId?: number | null;
  pickupFrom?: Date | string | null;
  pickupTo?: Date | string | null;
  upcomingOnly?: boolean;
  todayOnly?: boolean;
  includeDeleted?: boolean;
}
