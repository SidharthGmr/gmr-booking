import { PageFilterParams } from "./page.params";
import { FleetBookingStatus } from "../enum/own-fleet.enum";

export interface FleetCarFilterParams extends PageFilterParams {
  /** Plate, make or model. */
  vehicleTypeId?: number;
  isActive?: boolean;
  /** One fleet owner's garage. The API sets this from the caller, never from the client. */
  ownerId?: string;
}

export interface FleetDriverFilterParams extends PageFilterParams {
  /** Name, phone or licence number. */
  isActive?: boolean;
  /** One fleet owner's drivers. The API sets this from the caller, never from the client. */
  ownerId?: string;
}

export interface FleetBookingFilterParams extends PageFilterParams {
  status?: FleetBookingStatus;
  carId?: number;
  driverId?: number;
  /** A single day, YYYY-MM-DD in the fleet's time zone. Omit for every date. */
  bookingDate?: string;
  /** Rentals of one fleet owner's cars. The API sets this from the caller, never from the client. */
  ownerId?: string;
}
