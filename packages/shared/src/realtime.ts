/**
 * Realtime contract shared by the Socket.IO server (API) and client (web).
 *
 * The socket is a *notification* channel, not a second API: it tells each side
 * that something changed and carries the new booking with it. Anything the
 * client could not already fetch over REST is never pushed here, so the socket
 * can't widen what a user is allowed to see.
 */
import { BookingStatus, UserRole } from './enums';
import { IBooking } from './models/booking.model';
import { ICoordinates } from './models/location.model';
import { ISODateString } from './models/user.model';

/** Socket.IO endpoint. Mounted on the same HTTP server as the REST API. */
export const SOCKET_PATH = '/realtime';

/** Server → client event names. */
export const SocketEvent = {
  /** Connection accepted; carries the identity the server resolved from the token. */
  Ready: 'ready',
  /** A ride this user is part of changed state. */
  BookingUpdated: 'booking:updated',
  /** The open ride-request queue changed — drivers should refetch it. */
  RideRequestsChanged: 'booking:requests-changed',
  /** A driver's live position during an active ride. */
  DriverLocation: 'driver:location',
  /** The server rejected something the client asked for. */
  Problem: 'problem',
} as const;
export type SocketEvent = (typeof SocketEvent)[keyof typeof SocketEvent];

/** Client → server event names. */
export const SocketAction = {
  /** Subscribe to one ride's live channel (driver position). */
  JoinBooking: 'booking:join',
  LeaveBooking: 'booking:leave',
  /** Driver only: report the current GPS position for a ride in progress. */
  PushLocation: 'driver:location:push',
} as const;
export type SocketAction = (typeof SocketAction)[keyof typeof SocketAction];

/**
 * Why a booking event was sent. Mirrors BookingStatus plus the one case that
 * isn't a status of its own: a brand-new request going out to drivers.
 */
export const BookingEventType = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  ARRIVED: 'ARRIVED',
  STARTED: 'STARTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type BookingEventType = (typeof BookingEventType)[keyof typeof BookingEventType];

export interface SocketIdentity {
  userId: string;
  role: UserRole;
  /** Driver profile id — present only for drivers. */
  driverId: string | null;
}

export interface BookingEventPayload {
  event: BookingEventType;
  /** The ride as this recipient is allowed to see it. */
  booking: IBooking;
  /** Ready-to-show line, written from the recipient's point of view. */
  message: string;
  at: ISODateString;
}

export interface RideRequestsChangedPayload {
  /** The ride that appeared or disappeared — drivers refetch the queue either way. */
  bookingId: string;
  reason: 'NEW' | 'TAKEN' | 'CANCELLED';
  at: ISODateString;
}

export interface DriverLocationPayload extends ICoordinates {
  bookingId: string;
  /** Degrees clockwise from north, when the device reports it. */
  heading: number | null;
  /** Ground speed in km/h, when the device reports it. */
  speedKmph: number | null;
  at: ISODateString;
}

/** What a driver client sends; the server stamps the rest. */
export interface DriverLocationInput extends ICoordinates {
  bookingId: string;
  heading?: number | null;
  speedKmph?: number | null;
}

export interface SocketProblemPayload {
  action: string;
  message: string;
}

/** Events the server emits. Used to type both `io.emit` and the client's `on`. */
export interface ServerToClientEvents {
  [SocketEvent.Ready]: (identity: SocketIdentity) => void;
  [SocketEvent.BookingUpdated]: (payload: BookingEventPayload) => void;
  [SocketEvent.RideRequestsChanged]: (payload: RideRequestsChangedPayload) => void;
  [SocketEvent.DriverLocation]: (payload: DriverLocationPayload) => void;
  [SocketEvent.Problem]: (payload: SocketProblemPayload) => void;
}

/** Events the client emits. */
export interface ClientToServerEvents {
  [SocketAction.JoinBooking]: (bookingId: string) => void;
  [SocketAction.LeaveBooking]: (bookingId: string) => void;
  [SocketAction.PushLocation]: (input: DriverLocationInput) => void;
}

/**
 * Room names. Every socket joins its own user room and its role room on
 * connect; ride rooms are joined on request, after an authorisation check.
 */
export const socketRooms = {
  user: (userId: string) => `user:${userId}`,
  role: (role: UserRole) => `role:${role}`,
  booking: (bookingId: string) => `booking:${bookingId}`,
} as const;

/** Statuses during which a driver's device should be streaming its position. */
export const LOCATION_SHARING_STATUSES: BookingStatus[] = [
  BookingStatus.ACCEPTED,
  BookingStatus.ARRIVED,
  BookingStatus.STARTED,
];

/** How often a driver's device reports its position. */
export const DRIVER_LOCATION_INTERVAL_MS = 6_000;

/** Positions arriving faster than this from one socket are dropped. */
export const DRIVER_LOCATION_MIN_GAP_MS = 2_000;

/** A position older than this is treated as stale and no longer drawn. */
export const DRIVER_LOCATION_TTL_MS = 60_000;

/** Polling cadence for live data while the socket is connected (safety net). */
export const LIVE_FALLBACK_POLL_MS = 45_000;

/** Polling cadence when the socket is unavailable. */
export const LIVE_POLL_MS = 5_000;

/** The line each side sees for a given step of the ride. */
export const BOOKING_EVENT_MESSAGES: Record<
  BookingEventType,
  { customer: string; driver: string }
> = {
  REQUESTED: {
    customer: 'Looking for a driver near you…',
    driver: 'New ride request nearby',
  },
  ACCEPTED: {
    customer: 'A driver accepted your ride and is on the way',
    driver: 'You accepted this ride — head to the pickup point',
  },
  ARRIVED: {
    customer: 'Your driver has arrived at the pickup point',
    driver: 'Arrival reported — share the start code with the rider',
  },
  STARTED: {
    customer: 'Your trip has started',
    driver: 'Trip started — drive safe',
  },
  COMPLETED: {
    customer: 'Trip completed. Thanks for riding with us!',
    driver: 'Trip completed — remember to collect the fare',
  },
  CANCELLED: {
    customer: 'This ride was cancelled',
    driver: 'This ride was cancelled',
  },
};
