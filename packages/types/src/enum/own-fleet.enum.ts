/**
 * The company's own fleet: cars it owns, drivers it employs, and the rentals it sells at
 * the counter.
 *
 * Deliberately separate from the marketplace enums next door. A `Driver` is a partner who
 * signs in and chooses which rides to take; a `FleetDriver` is an employee who is told
 * which car to take and has no login at all. Collapsing the two into one table would mean
 * every marketplace query carrying a flag to exclude the half it does not mean.
 */

/** Whether the car comes back with the customer. */
export type FleetTripType = 'ONE_WAY' | 'ROUND_TRIP';

export enum FleetTripTypeEnum {
  OneWay = 'ONE_WAY',
  RoundTrip = 'ROUND_TRIP',
}

export const FLEET_TRIP_TYPE_LABELS: Record<FleetTripType, string> = {
  ONE_WAY: 'One way',
  ROUND_TRIP: 'Round trip',
};

export type FleetBookingStatus = 'CONFIRMED' | 'ON_TRIP' | 'COMPLETED' | 'CANCELLED';

export enum FleetBookingStatusEnum {
  Confirmed = 'CONFIRMED',
  OnTrip = 'ON_TRIP',
  Completed = 'COMPLETED',
  Cancelled = 'CANCELLED',
}

export const FLEET_BOOKING_STATUS_LABELS: Record<FleetBookingStatus, string> = {
  CONFIRMED: 'Confirmed',
  ON_TRIP: 'On trip',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

/**
 * Where a rental may go next.
 *
 * A rental runs forwards only. COMPLETED and CANCELLED are terminal, which is what stops a
 * finished trip being reopened to change its price.
 */
export const FLEET_BOOKING_TRANSITIONS: Record<FleetBookingStatus, FleetBookingStatus[]> = {
  CONFIRMED: ['ON_TRIP', 'CANCELLED'],
  ON_TRIP: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

/** A rental in one of these still holds its car and driver, so it blocks another booking. */
export const FLEET_BLOCKING_STATUSES: FleetBookingStatus[] = ['CONFIRMED', 'ON_TRIP'];

/** Only a confirmed rental may be edited; by ON_TRIP the car has left. */
export const FLEET_EDITABLE_STATUSES: FleetBookingStatus[] = ['CONFIRMED'];

/**
 * The steps a fleet driver taps on their trip link, in order.
 *
 * One way and round trip have different middle steps on purpose: a one-way driver drops
 * the customer and drives home empty, which is the event the office wants to hear about,
 * while a round-trip driver waits and brings them back.
 */
export type FleetTripAction = 'START' | 'DROPPED' | 'REACHED_DESTINATION' | 'COMPLETE' | 'BACK_AT_BASE';

export enum FleetTripActionEnum {
  Start = 'START',
  /** One way only: the customer is out and the car is now returning empty. */
  Dropped = 'DROPPED',
  /** Round trip only: at the far end, waiting to bring the customer back. */
  ReachedDestination = 'REACHED_DESTINATION',
  Complete = 'COMPLETE',
  /** One way only: the empty car is home, so it leaves the returning-empty board. */
  BackAtBase = 'BACK_AT_BASE',
}

/** The one button a driver is shown, by trip type and current state. */
export const FLEET_TRIP_NEXT_ACTION_LABELS: Record<FleetTripAction, string> = {
  START: 'Start trip',
  DROPPED: 'Customer dropped',
  REACHED_DESTINATION: 'Reached destination',
  COMPLETE: 'Trip complete',
  BACK_AT_BASE: 'Reached base',
};

/** Steps that end a customer's ride ask for a second tap before they are sent. */
export const FLEET_TRIP_CONFIRM_ACTIONS: FleetTripAction[] = ['DROPPED', 'COMPLETE'];

/**
 * The fleet's working time zone.
 *
 * "Today" has to mean the same day to the manager at the counter and to the server, which
 * may be in another zone entirely - so the window is computed in this zone, never from the
 * server's local clock.
 */
export const FLEET_TIME_ZONE = 'Asia/Kolkata';

/**
 * How far ahead the counter may book: today, through the same day-of-month this many
 * calendar months out. Months rather than days because the horizon is quoted to customers
 * in months ("we take bookings two months ahead"), and a day count drifts against that.
 */
export const FLEET_BOOKING_HORIZON_MONTHS = 2;

/** A trip link dies at the end of the day after the booking's date. */
export const FLEET_TRIP_LINK_GRACE_DAYS = 1;
