import {
  BookingStatus,
  DriverTripAction,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  FleetTripType,
} from './enums';

export const API_PREFIX = '/api/v1';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** Average city speed used to estimate trip duration (no live GPS in v1). */
export const AVERAGE_CITY_SPEED_KMPH = 28;

/** Shortest / longest trip the platform accepts. */
export const MIN_TRIP_DISTANCE_KM = 0.2;
export const MAX_TRIP_DISTANCE_KM = 300;

/** A ride request with no driver after this many minutes is auto-cancelled. */
export const BOOKING_REQUEST_TTL_MINUTES = 15;

/** Allowed next states for each booking state. */
export const BOOKING_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: [BookingStatus.ACCEPTED, BookingStatus.CANCELLED],
  ACCEPTED: [BookingStatus.ARRIVED, BookingStatus.CANCELLED],
  ARRIVED: [BookingStatus.STARTED, BookingStatus.CANCELLED],
  STARTED: [BookingStatus.COMPLETED],
  COMPLETED: [],
  CANCELLED: [],
};

/** Happy-path order, used for timelines and progress indicators. */
export const BOOKING_LIFECYCLE: BookingStatus[] = [
  BookingStatus.REQUESTED,
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.STARTED,
  BookingStatus.COMPLETED,
];

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.REQUESTED,
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.STARTED,
];

export const DRIVER_ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.STARTED,
];

/** States from which a customer may cancel. Admins can also cancel a STARTED ride. */
export const CUSTOMER_CANCELLABLE_STATUSES: BookingStatus[] = [
  BookingStatus.REQUESTED,
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  REQUESTED: 'Finding a driver',
  ACCEPTED: 'Driver on the way',
  ARRIVED: 'Driver has arrived',
  STARTED: 'On trip',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

// ── Own fleet ───────────────────────────────────────────────────────────────

/** Time zone that defines "today" / "tomorrow" for fleet bookings. */
export const FLEET_TIMEZONE = 'Asia/Kolkata';
/** UTC offset of FLEET_TIMEZONE (India has no daylight saving). */
export const FLEET_TIMEZONE_OFFSET = '+05:30';
/** Fleet bookings may be made this many days ahead (0 = today, 1 = tomorrow). */
export const FLEET_BOOKING_DAYS_AHEAD = 1;

export const FLEET_BOOKING_STATUS_TRANSITIONS: Record<FleetBookingStatus, FleetBookingStatus[]> = {
  CONFIRMED: [FleetBookingStatus.ONGOING, FleetBookingStatus.CANCELLED],
  ONGOING: [FleetBookingStatus.COMPLETED, FleetBookingStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

/** Bookings in these states hold the car and driver. */
export const FLEET_BLOCKING_STATUSES: FleetBookingStatus[] = [
  FleetBookingStatus.CONFIRMED,
  FleetBookingStatus.ONGOING,
];

export const FLEET_BOOKING_STATUS_LABELS: Record<FleetBookingStatus, string> = {
  CONFIRMED: 'Confirmed',
  ONGOING: 'On trip',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const FLEET_BOOKING_TYPE_LABELS: Record<FleetBookingType, string> = {
  FULL_DAY: 'Full day',
  TIME_SLOT: 'Time slot',
};

export const FLEET_TRIP_TYPE_LABELS: Record<FleetTripType, string> = {
  ONE_WAY: 'One way',
  ROUND_TRIP: 'Round trip',
};

export const FLEET_RETURN_STATE_LABELS: Record<FleetReturnState, string> = {
  RETURNING_EMPTY: 'Returning empty',
  RETURN_BOOKED: 'Return booked',
  BACK_AT_BASE: 'Back at base',
};

export const DRIVER_TRIP_ACTION_LABELS: Record<DriverTripAction, string> = {
  START: 'Start trip',
  DROPPED: 'Customer dropped',
  REACHED_DESTINATION: 'Reached destination',
  COMPLETE: 'Trip complete',
  BACK_AT_BASE: 'Reached base',
};

/** How often the admin panel checks for new alerts. */
export const ADMIN_ALERT_POLL_MS = 20_000;
