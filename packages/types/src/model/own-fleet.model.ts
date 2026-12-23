import { FleetBookingStatus, FleetTripAction, FleetTripType } from "../enum/own-fleet.enum";

export interface CreateFleetCarModel {
  registrationNumber: string;
  make?: string | null;
  model?: string | null;
  manufactureYear?: number | null;
  color?: string | null;
  seatingCapacity?: number;
  vehicleTypeId?: number | null;
  defaultDriverId?: number | null;
  isActive?: boolean;
  notes?: string | null;
}

export type UpdateFleetCarModel = Partial<CreateFleetCarModel>;

export interface CreateFleetDriverModel {
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry?: Date | string | null;
  isActive?: boolean;
  notes?: string | null;
}

export type UpdateFleetDriverModel = Partial<CreateFleetDriverModel>;

/**
 * A rental taken at the counter.
 *
 * `price` is entered by hand and is authoritative here, unlike a marketplace fare: this is
 * a negotiated counter price, not a metered one, so there is nothing for the server to
 * recompute. It is still validated as a positive number, and only a fleet manager can send
 * it - a customer never touches this endpoint.
 */
export interface CreateFleetBookingModel {
  carId: number;
  /** Omit to take the car's default driver. */
  driverId?: number | null;
  customerName: string;
  customerPhone: string;
  fromAddress: string;
  /** From the place search, when one was used. A hand-typed address has no fix. */
  fromLatitude?: number | null;
  fromLongitude?: number | null;
  toAddress: string;
  toLatitude?: number | null;
  toLongitude?: number | null;
  tripType?: FleetTripType;
  /** The day, as YYYY-MM-DD in the fleet's time zone. Today or tomorrow only. */
  bookingDate: string;
  isFullDay?: boolean;
  /** HH:mm. Required unless the booking is for the full day. */
  startTime?: string | null;
  endTime?: string | null;
  /** HH:mm. Required for a round trip: when the customer heads back. */
  returnTime?: string | null;
  price: number;
  /** Taken at the counter. Never more than `price`; the balance is the difference. */
  advanceAmount?: number | null;
  /** Set when this rental is the return leg sold off another trip's empty drive home. */
  returnForBookingId?: number | null;
}

export type UpdateFleetBookingModel = Partial<Omit<CreateFleetBookingModel, 'returnForBookingId'>>;

/** Moving a rental along from the office. */
export interface UpdateFleetBookingStatusModel {
  status: FleetBookingStatus;
  cancellationReason?: string | null;
}

/** The one step a driver taps on their trip link. */
export interface FleetTripActionModel {
  action: FleetTripAction;
}
