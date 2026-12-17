/**
 * Booking domain enums.
 *
 * Each is the project's standard pair: a string-union type, which is what a DTO field is
 * typed as so a Prisma enum value assigns straight into it, plus a runtime enum that
 * components and services compare against.
 */

export type TripType = 'ONE_WAY' | 'ROUND_TRIP' | 'HOURLY' | 'AIRPORT_PICKUP' | 'AIRPORT_DROP' | 'OUTSTATION';

export enum TripTypeEnum {
  OneWay = 'ONE_WAY',
  RoundTrip = 'ROUND_TRIP',
  Hourly = 'HOURLY',
  AirportPickup = 'AIRPORT_PICKUP',
  AirportDrop = 'AIRPORT_DROP',
  Outstation = 'OUTSTATION',
}

/** Human labels for the trip types, so every screen spells them the same way. */
export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  ONE_WAY: 'One way',
  ROUND_TRIP: 'Round trip',
  HOURLY: 'Hourly rental',
  AIRPORT_PICKUP: 'Airport pickup',
  AIRPORT_DROP: 'Airport drop',
  OUTSTATION: 'Outstation',
};

/**
 * Where a booking is in its life.
 *
 * The on-demand ride flow the customer and driver screens speak maps onto these names:
 * requested is `PENDING`, accepted is `ASSIGNED`, started is `ON_TRIP`. One vocabulary,
 * one transition table, and the back office keeps the words it already used.
 */
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'ASSIGNED' | 'ARRIVED' | 'ON_TRIP' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export enum BookingStatusEnum {
  Pending = 'PENDING',
  Confirmed = 'CONFIRMED',
  Assigned = 'ASSIGNED',
  Arrived = 'ARRIVED',
  OnTrip = 'ON_TRIP',
  Completed = 'COMPLETED',
  Cancelled = 'CANCELLED',
  NoShow = 'NO_SHOW',
}

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  ASSIGNED: 'Assigned',
  ARRIVED: 'Driver arrived',
  ON_TRIP: 'On trip',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No show',
};

/**
 * The same statuses told from the rider's seat. "Assigned" is back-office language; a
 * customer wants to know a driver is on the way.
 */
export const RIDE_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: 'Looking for a driver',
  CONFIRMED: 'Confirmed',
  ASSIGNED: 'Driver on the way',
  ARRIVED: 'Driver has arrived',
  ON_TRIP: 'On the way to your destination',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No show',
};

/**
 * Which statuses a booking may move to from each state. A trip runs forwards only;
 * CANCELLED and NO_SHOW are reachable from anything still open, and COMPLETED, CANCELLED
 * and NO_SHOW are terminal - nothing leaves them.
 *
 * Shared rather than duplicated: the API enforces it and the admin UI uses the same map to
 * decide which buttons to offer, so the two can never disagree.
 */
export const BOOKING_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'ASSIGNED', 'CANCELLED'],
  CONFIRMED: ['ASSIGNED', 'CANCELLED', 'NO_SHOW'],
  ASSIGNED: ['ARRIVED', 'ON_TRIP', 'CONFIRMED', 'CANCELLED', 'NO_SHOW'],
  ARRIVED: ['ON_TRIP', 'CANCELLED', 'NO_SHOW'],
  ON_TRIP: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

/**
 * The moves a driver may make on their own ride, and nothing else. The admin table above
 * is wider on purpose - a dispatcher can cancel or mark a no-show; a driver cannot wind a
 * trip backwards.
 */
export const DRIVER_STATUS_TRANSITIONS: Record<string, BookingStatus[]> = {
  ASSIGNED: ['ARRIVED'],
  ARRIVED: ['ON_TRIP'],
  ON_TRIP: ['COMPLETED'],
};

/**
 * Statuses a customer may cancel from.
 *
 * Once the meter is running the ride is no longer the customer's to call off; a driver
 * already at the kerb still is, which is what the cancellation fee is for.
 */
export const CUSTOMER_CANCELLABLE_STATUSES: BookingStatus[] = ['PENDING', 'CONFIRMED', 'ASSIGNED', 'ARRIVED'];

/** A driver is holding the car for this ride and cannot take another. */
export const DRIVER_ENGAGED_STATUSES: BookingStatus[] = ['ASSIGNED', 'ARRIVED', 'ON_TRIP'];

/** A booking in one of these is finished with; it no longer occupies a driver or a cab. */
export const TERMINAL_BOOKING_STATUSES: BookingStatus[] = ['COMPLETED', 'CANCELLED', 'NO_SHOW'];

/** Statuses that still hold a driver and vehicle, used by the double-booking check. */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'CONFIRMED', 'ASSIGNED', 'ARRIVED', 'ON_TRIP'];

export type BookingSource = 'ADMIN' | 'WEBSITE' | 'PHONE' | 'WALK_IN';

export enum BookingSourceEnum {
  Admin = 'ADMIN',
  Website = 'WEBSITE',
  Phone = 'PHONE',
  WalkIn = 'WALK_IN',
}

export const BOOKING_SOURCE_LABELS: Record<BookingSource, string> = {
  ADMIN: 'Admin',
  WEBSITE: 'Website',
  PHONE: 'Phone',
  WALK_IN: 'Walk-in',
};

export type PaymentMode = 'CASH' | 'CARD' | 'UPI' | 'NETBANKING' | 'WALLET' | 'CORPORATE';

export enum PaymentModeEnum {
  Cash = 'CASH',
  Card = 'CARD',
  Upi = 'UPI',
  NetBanking = 'NETBANKING',
  Wallet = 'WALLET',
  Corporate = 'CORPORATE',
}

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  UPI: 'UPI',
  NETBANKING: 'Net banking',
  WALLET: 'Wallet',
  CORPORATE: 'Corporate account',
};

export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUNDED';

export enum PaymentStatusEnum {
  Unpaid = 'UNPAID',
  PartiallyPaid = 'PARTIALLY_PAID',
  Paid = 'PAID',
  Refunded = 'REFUNDED',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Part paid',
  PAID: 'Paid',
  REFUNDED: 'Refunded',
};
