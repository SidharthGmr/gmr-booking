/**
 * Enums are declared as `const` objects + union types so they:
 *  - exist at runtime (usable in UI dropdowns and backend logic), and
 *  - stay structurally identical to the Prisma-generated string unions.
 */

export const UserRole = {
  CUSTOMER: 'CUSTOMER',
  DRIVER: 'DRIVER',
  /** Runs their own sub-fleet: their own fleet drivers, cars and bookings. */
  AGENT: 'AGENT',
  ADMIN: 'ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  BLOCKED: 'BLOCKED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const VerificationStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const AvailabilityStatus = {
  ONLINE: 'ONLINE',
  OFFLINE: 'OFFLINE',
  ON_TRIP: 'ON_TRIP',
} as const;
export type AvailabilityStatus = (typeof AvailabilityStatus)[keyof typeof AvailabilityStatus];

export const BookingStatus = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  ARRIVED: 'ARRIVED',
  STARTED: 'STARTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export const PaymentMethod = {
  CASH: 'CASH',
  ONLINE: 'ONLINE',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const VehicleType = {
  MINI: 'MINI',
  SEDAN: 'SEDAN',
  SUV: 'SUV',
} as const;
export type VehicleType = (typeof VehicleType)[keyof typeof VehicleType];

export const SortOrder = {
  ASC: 'asc',
  DESC: 'desc',
} as const;
export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

/** Own-fleet rentals: whole day or a time window on the booking date. */
export const FleetBookingType = {
  FULL_DAY: 'FULL_DAY',
  TIME_SLOT: 'TIME_SLOT',
} as const;
export type FleetBookingType = (typeof FleetBookingType)[keyof typeof FleetBookingType];

export const FleetBookingStatus = {
  CONFIRMED: 'CONFIRMED',
  ONGOING: 'ONGOING',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type FleetBookingStatus = (typeof FleetBookingStatus)[keyof typeof FleetBookingStatus];

export const FleetTripType = {
  ONE_WAY: 'ONE_WAY',
  ROUND_TRIP: 'ROUND_TRIP',
} as const;
export type FleetTripType = (typeof FleetTripType)[keyof typeof FleetTripType];

/** What a car is doing after a one-way drop. */
export const FleetReturnState = {
  RETURNING_EMPTY: 'RETURNING_EMPTY',
  RETURN_BOOKED: 'RETURN_BOOKED',
  BACK_AT_BASE: 'BACK_AT_BASE',
} as const;
export type FleetReturnState = (typeof FleetReturnState)[keyof typeof FleetReturnState];

export const AdminAlertType = {
  FLEET_RETURNING_EMPTY: 'FLEET_RETURNING_EMPTY',
} as const;
export type AdminAlertType = (typeof AdminAlertType)[keyof typeof AdminAlertType];

/** Steps a fleet driver can report from their trip link. */
export const DriverTripAction = {
  START: 'START',
  DROPPED: 'DROPPED',
  REACHED_DESTINATION: 'REACHED_DESTINATION',
  COMPLETE: 'COMPLETE',
  BACK_AT_BASE: 'BACK_AT_BASE',
} as const;
export type DriverTripAction = (typeof DriverTripAction)[keyof typeof DriverTripAction];
