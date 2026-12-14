import {
  DriverTripAction,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  FleetTripType,
  VehicleType,
} from '../enums';

// ── Fleet drivers ───────────────────────────────────────────────────────────

export interface CreateFleetDriverDto {
  name: string;
  phone: string;
  licenseNumber: string;
  /** ISO date (YYYY-MM-DD) or null. */
  licenseExpiry?: string | null;
  isActive?: boolean;
  notes?: string | null;
}

export type UpdateFleetDriverDto = Partial<CreateFleetDriverDto>;

// ── Fleet cars ──────────────────────────────────────────────────────────────

export interface CreateFleetCarDto {
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  type: VehicleType;
  seats: number;
  isActive?: boolean;
  /** Driver who usually drives this car (pre-filled on new bookings). */
  defaultDriverId?: string | null;
}

export type UpdateFleetCarDto = Partial<CreateFleetCarDto>;

// ── Fleet bookings ──────────────────────────────────────────────────────────

export interface FleetPlaceDto {
  address: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface CreateFleetBookingDto {
  carId: string;
  /** Defaults to the car's default driver. */
  driverId?: string | null;
  customerName: string;
  customerPhone: string;
  from: FleetPlaceDto;
  to: FleetPlaceDto;
  /** YYYY-MM-DD — must be today or tomorrow (fleet time zone). */
  bookingDate: string;
  type: FleetBookingType;
  /** HH:mm (24h), fleet time zone. Required for TIME_SLOT. */
  startTime?: string | null;
  /** HH:mm (24h), fleet time zone. Required for TIME_SLOT. */
  endTime?: string | null;
  price: number;
  notes?: string | null;
  /** Defaults to ONE_WAY. */
  tripType?: FleetTripType;
  /** HH:mm — ROUND_TRIP only: when the customer leaves the destination to come back. */
  returnTime?: string | null;
  /** The one-way booking whose empty return leg this booking fills. */
  returnForBookingId?: string | null;
}

export type UpdateFleetBookingDto = Partial<Omit<CreateFleetBookingDto, 'returnForBookingId'>>;

export interface UpdateFleetReturnStateDto {
  state: typeof FleetReturnState.BACK_AT_BASE;
}

export interface DriverTripActionDto {
  action: DriverTripAction;
}

export interface UpdateFleetBookingStatusDto {
  status: typeof FleetBookingStatus.ONGOING
    | typeof FleetBookingStatus.COMPLETED
    | typeof FleetBookingStatus.CANCELLED;
  /** Used when cancelling. */
  reason?: string;
}
