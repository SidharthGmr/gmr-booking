import { BookingEventType, DriverLocationPayload, IBooking } from '@taxi/shared';
import type { Server } from 'socket.io';

/**
 * One booking change, pre-rendered for each audience.
 *
 * The caller maps the booking twice because the two copies differ: only the
 * ride's own customer may see the start code. Keeping that decision in the
 * service that already owns it means the realtime layer never has to reason
 * about redaction.
 */
export interface BookingBroadcast {
  event: BookingEventType;
  /** Copy for the ride's customer — may include the start code. */
  forCustomer: IBooking;
  /** Redacted copy for the assigned driver and for admins. */
  forStaff: IBooking;
}

export interface IRealtimeService {
  /** Called once at boot, after the HTTP server is listening. */
  attach(io: Server): void;
  /** False until `attach` runs, and in any process started without a socket server. */
  readonly isEnabled: boolean;

  /** Push a ride change to its customer, its driver and the admin room. */
  broadcastBooking(broadcast: BookingBroadcast): void;

  /** Tell online drivers the open-request queue changed, without leaking its contents. */
  notifyRideRequestsChanged(bookingId: string, reason: 'NEW' | 'TAKEN' | 'CANCELLED'): void;

  /** Relay a driver's position to everyone subscribed to that ride. */
  publishDriverLocation(payload: DriverLocationPayload): void;
}
