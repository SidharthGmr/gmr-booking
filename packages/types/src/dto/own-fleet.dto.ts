import { FleetBookingStatus, FleetTripAction, FleetTripType } from "../enum/own-fleet.enum";

/** A car the company owns, as the fleet screens show it. */
export interface FleetCarDto {
  id: number;
  /** The fleet owner whose car this is; null means the company's own garage. */
  ownerId: string | null;
  registrationNumber: string;
  make: string | null;
  model: string | null;
  manufactureYear: number | null;
  color: string | null;
  seatingCapacity: number;
  vehicleTypeId: number | null;
  vehicleTypeName: string | null;
  /** Who normally drives it. The booking form starts here and can be changed. */
  defaultDriverId: number | null;
  defaultDriverName: string | null;
  isActive: boolean;
  notes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** An employed driver. No login: they work from the trip link they are sent. */
export interface FleetDriverDto {
  id: number;
  /** The fleet owner who employs this driver; null means the company's own staff. */
  ownerId: string | null;
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: Date | string | null;
  /** True when the licence has lapsed, worked out server-side so every screen agrees. */
  isLicenceExpired: boolean;
  isActive: boolean;
  notes: string | null;
  /** How many cars list them as the default driver. */
  defaultForCarCount: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** The car and driver on a rental, flattened so a list needs no second query. */
export interface FleetBookingSummaryDto {
  carId: number;
  registrationNumber: string;
  carLabel: string;
  driverId: number;
  driverName: string;
  driverPhone: string;
}

export interface FleetBookingDto {
  id: number;
  /** Follows the car: the fleet owner whose rental this is, null for the company's. */
  ownerId: string | null;
  /** FL-YYMMDD-XXXXX. Shown to the customer and quoted back on the phone. */
  reference: string;
  status: FleetBookingStatus;
  tripType: FleetTripType;

  customerName: string;
  customerPhone: string;

  fromAddress: string;
  fromLatitude: number | null;
  fromLongitude: number | null;
  toAddress: string;
  toLatitude: number | null;
  toLongitude: number | null;

  /** The calendar day, in the fleet's time zone. */
  bookingDate: Date | string;
  isFullDay: boolean;
  /** The window the car is held for. A full day is the whole of `bookingDate`. */
  slotStart: Date | string;
  slotEnd: Date | string;
  /** Round trips only: when the customer leaves the destination. */
  returnAt: Date | string | null;

  price: number;
  /** What the customer has already paid, if anything. */
  advanceAmount: number | null;
  /** price - advanceAmount. Derived on read so the two can never disagree. */
  balanceAmount: number;

  car: FleetBookingSummaryDto;

  startedAt: Date | string | null;
  droppedAt: Date | string | null;
  completedAt: Date | string | null;
  cancelledAt: Date | string | null;
  cancellationReason: string | null;

  /** Set when a one-way car is driving home empty; cleared when it reaches base. */
  returningEmptyAt: Date | string | null;
  backAtBaseAt: Date | string | null;
  /** The return leg sold off this trip's empty drive home, if one was. */
  returnBookingId: number | null;
  returnBookingReference: string | null;

  /**
   * The credential inside the driver's trip link (/trip/<token>).
   *
   * Safe here because every endpoint that returns a FleetBookingDto sits behind
   * authenticateToken + the fleet roles; the public trip endpoint serves
   * FleetTripLinkDto, which never carries it. The office needs it to copy or
   * WhatsApp the link to the driver.
   */
  tripToken: string;

  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** One car's row on the day schedule, with the blocks already resolved. */
export interface FleetScheduleRowDto {
  car: FleetCarDto;
  bookings: FleetBookingDto[];
  /** True when the whole day is taken, so the row's Book button is dead. */
  isFullyBooked: boolean;
}

/** A car on the returning-empty board. */
export interface ReturningEmptyDto {
  bookingId: number;
  reference: string;
  registrationNumber: string;
  driverId: number;
  driverName: string;
  driverPhone: string;
  /** Where the customer got out - where the car is now. */
  emptyAt: string;
  /** Where it started, which is where it is heading back to. */
  returningTo: string;
  droppedAt: Date | string;
  /** Set once a return customer has been sold the drive home. */
  returnBookingReference: string | null;
}

/**
 * The trip as the driver's phone sees it.
 *
 * Note what is missing: price, internal notes, the customer's other bookings. Whoever
 * holds the link holds it without signing in, so it carries only what is needed to drive
 * the trip.
 */
export interface FleetTripLinkDto {
  reference: string;
  status: FleetBookingStatus;
  tripType: FleetTripType;
  customerName: string;
  customerPhone: string;
  fromAddress: string;
  toAddress: string;
  bookingDate: Date | string;
  isFullDay: boolean;
  slotStart: Date | string;
  slotEnd: Date | string;
  returnAt: Date | string | null;
  registrationNumber: string;
  carLabel: string;
  driverName: string;
  /** The single step this driver may take next, or null when there is nothing left. */
  nextAction: FleetTripAction | null;
  /** True once the car is driving home empty. */
  isReturningEmpty: boolean;
}

/** Whether a car is free for a proposed window, as the booking form shows it. */
export interface FleetAvailabilityDto {
  carId: number;
  registrationNumber: string;
  isAvailable: boolean;
  /** The rental in the way, when there is one. */
  conflictReference: string | null;
  conflictFrom: Date | string | null;
  conflictTo: Date | string | null;
}
