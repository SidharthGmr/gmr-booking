import {
  BOOKING_EVENT_MESSAGES,
  BookingEventPayload,
  BookingEventType,
  ClientToServerEvents,
  DriverLocationPayload,
  IBooking,
  ServerToClientEvents,
  SocketEvent,
  socketRooms,
  UserRole,
} from '@taxi/shared';
import { injectable } from 'inversify';
import type { Server } from 'socket.io';
import { BookingBroadcast, IRealtimeService } from '../interfaces/services';

type RealtimeServer = Server<ClientToServerEvents, ServerToClientEvents>;

/**
 * Fan-out side of the realtime layer.
 *
 * Bound as a singleton in the container so any service can inject it, and given
 * its Socket.IO server at boot. Until then — and in processes started without
 * one, such as scripts and tests — every emit is a no-op, so business logic
 * never has to check whether sockets are running.
 */
@injectable()
export class RealtimeService implements IRealtimeService {
  private io: RealtimeServer | null = null;

  attach(io: Server): void {
    this.io = io as RealtimeServer;
  }

  get isEnabled(): boolean {
    return this.io !== null;
  }

  broadcastBooking({ event, forCustomer, forStaff }: BookingBroadcast): void {
    if (!this.io) return;
    const at = new Date().toISOString();
    const copy = BOOKING_EVENT_MESSAGES[event];

    this.emitBooking(socketRooms.user(forCustomer.customerId), {
      event,
      booking: forCustomer,
      message: copy.customer,
      at,
    });

    // The driver is addressed by their *user* id — that is who holds the socket.
    const driverUserId = forStaff.driver?.userId;
    if (driverUserId) {
      this.emitBooking(socketRooms.user(driverUserId), {
        event,
        booking: forStaff,
        message: copy.driver,
        at,
      });
    }

    // Admins watch every ride; they get the redacted copy like any other staff.
    this.emitBooking(socketRooms.role(UserRole.ADMIN), {
      event,
      booking: forStaff,
      message: copy.driver,
      at,
    });
  }

  notifyRideRequestsChanged(bookingId: string, reason: 'NEW' | 'TAKEN' | 'CANCELLED'): void {
    if (!this.io) return;
    // Only the id travels: which drivers may see the ride, and what of it, stays
    // a question for the REST endpoint that already answers it.
    this.io
      .to(socketRooms.role(UserRole.DRIVER))
      .emit(SocketEvent.RideRequestsChanged, { bookingId, reason, at: new Date().toISOString() });
  }

  publishDriverLocation(payload: DriverLocationPayload): void {
    if (!this.io) return;
    this.io.to(socketRooms.booking(payload.bookingId)).emit(SocketEvent.DriverLocation, payload);
  }

  private emitBooking(room: string, payload: BookingEventPayload): void {
    this.io?.to(room).emit(SocketEvent.BookingUpdated, payload);
  }
}

/** Maps a booking status to the event type announced for it. */
export const bookingEventFor = (booking: IBooking): BookingEventType =>
  booking.status as BookingEventType;
