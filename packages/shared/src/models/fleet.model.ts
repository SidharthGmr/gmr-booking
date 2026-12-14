import {
  AdminAlertType,
  DriverTripAction,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  FleetTripType,
  VehicleType,
} from '../enums';
import { ISODateString } from './user.model';

export interface IFleetDriver {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  /** YYYY-MM-DD */
  licenseExpiry: string | null;
  isActive: boolean;
  notes: string | null;
  /** Owning agent user id; null = the house fleet managed by admins. */
  agentId: string | null;
  /** Cars that have this driver as their default. */
  carCount?: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface IFleetDriverSummary {
  id: string;
  name: string;
  phone: string;
}

export interface IFleetCar {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  type: VehicleType;
  seats: number;
  isActive: boolean;
  defaultDriverId: string | null;
  defaultDriver: IFleetDriverSummary | null;
  /** Owning agent user id; null = the house fleet managed by admins. */
  agentId: string | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface IFleetCarSummary {
  id: string;
  make: string;
  model: string;
  color: string;
  plateNumber: string;
  type: VehicleType;
}

export interface IFleetPlace {
  address: string;
  latitude: number | null;
  longitude: number | null;
}

export interface IFleetBooking {
  id: string;
  bookingNumber: string;
  car: IFleetCarSummary;
  driver: IFleetDriverSummary;
  customerName: string;
  customerPhone: string;
  from: IFleetPlace;
  to: IFleetPlace;
  /** YYYY-MM-DD */
  bookingDate: string;
  type: FleetBookingType;
  /** HH:mm in the fleet time zone (TIME_SLOT only). */
  startTime: string | null;
  endTime: string | null;
  startAt: ISODateString | null;
  endAt: ISODateString | null;
  price: number;
  notes: string | null;
  status: FleetBookingStatus;
  cancellationReason: string | null;
  tripType: FleetTripType;
  /** HH:mm, ROUND_TRIP only. */
  returnTime: string | null;
  startedAt: ISODateString | null;
  droppedAt: ISODateString | null;
  completedAt: ISODateString | null;
  returnState: FleetReturnState | null;
  returnStateAt: ISODateString | null;
  /** Booking sold for this trip's empty return leg. */
  returnBookingNumber: string | null;
  /** Booking whose empty return leg this one fills. */
  returnForBookingNumber: string | null;
  /** App-relative path of the driver's trip page, e.g. `/trip/abc…`. */
  driverLink: string;
  /** Owning agent user id; null = the house fleet managed by admins. */
  agentId: string | null;
  createdByName: string | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** What the driver sees on their no-login trip page (no price, notes or admin data). */
export interface IDriverTrip {
  bookingNumber: string;
  status: FleetBookingStatus;
  tripType: FleetTripType;
  type: FleetBookingType;
  bookingDate: string;
  startTime: string | null;
  endTime: string | null;
  returnTime: string | null;
  car: IFleetCarSummary;
  driverName: string;
  customerName: string;
  customerPhone: string;
  from: IFleetPlace;
  to: IFleetPlace;
  startedAt: ISODateString | null;
  droppedAt: ISODateString | null;
  completedAt: ISODateString | null;
  returnState: FleetReturnState | null;
  /** Steps the driver may take now, in order (usually one). */
  nextActions: DriverTripAction[];
}

export interface IAdminAlert {
  id: string;
  type: AdminAlertType;
  title: string;
  message: string;
  fleetBookingId: string | null;
  readAt: ISODateString | null;
  createdAt: ISODateString;
}

export interface IAdminAlertFeed {
  items: IAdminAlert[];
  unreadCount: number;
}

/** One car's schedule for a single day. */
export interface IFleetCarSchedule {
  car: IFleetCar;
  bookings: IFleetBooking[];
  /** True when a full-day booking holds the car. */
  fullyBooked: boolean;
}

export interface IFleetAvailability {
  /** YYYY-MM-DD */
  date: string;
  cars: IFleetCarSchedule[];
}
