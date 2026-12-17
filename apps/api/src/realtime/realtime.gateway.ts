import type { Server } from 'socket.io';
import { RealtimeEventEnum, roleRoom, userRoom } from '@cms/types';
import type { RealtimeNotificationPayload, RideRequestedPayload, RideUpdatedPayload } from '@cms/types';
import logger from '../utils/logger';

/**
 * The one place anything in the app reaches the websocket layer.
 *
 * It is a module singleton rather than a DI binding on purpose: the Socket.IO server is tied
 * to the HTTP server's lifetime, not to a request, and the services that emit must not have
 * to know whether a socket server exists at all. On Vercel's serverless runtime it never
 * does - `attach` is simply never called, every emit is a no-op, and the notification rows
 * still get written, so the bell keeps working on its poll.
 *
 * Emitting never throws. These calls sit after a booking or a ride change has already
 * committed; a broken socket must not fail the thing it was reporting.
 */

let io: Server | null = null;

export const attachRealtimeServer = (server: Server): void => {
  io = server;
};

export const detachRealtimeServer = (): void => {
  io = null;
};

export const isRealtimeEnabled = (): boolean => io !== null;

/** Rooms are addressed by person, so a user signed in on phone and laptop gets both. */
const emitToUsers = (userIds: readonly string[], event: string, payload: unknown): void => {
  if (!io) return;

  const rooms = [...new Set(userIds.filter(Boolean))].map(userRoom);
  if (rooms.length === 0) return;

  try {
    io.to(rooms).emit(event, payload);
  } catch (error) {
    logger.error('realtime emit failed', { event, error: (error as Error)?.message });
  }
};

const emitToRoles = (roles: readonly string[], event: string, payload: unknown): void => {
  if (!io) return;

  try {
    io.to(roles.map(roleRoom)).emit(event, payload);
  } catch (error) {
    logger.error('realtime emit failed', { event, error: (error as Error)?.message });
  }
};

export const realtime = {
  /** A notification row that was just written, pushed to the person it belongs to. */
  notification(userIds: readonly string[], payload: RealtimeNotificationPayload): void {
    emitToUsers(userIds, RealtimeEventEnum.NotificationNew, payload);
  },

  /** A new open booking, pushed to the drivers who are online and eligible to take it. */
  rideRequested(driverUserIds: readonly string[], payload: RideRequestedPayload): void {
    emitToUsers(driverUserIds, RealtimeEventEnum.RideRequested, payload);
  },

  /** A ride that moved - accepted, arrived, started, completed, cancelled. */
  rideUpdated(userIds: readonly string[], payload: RideUpdatedPayload): void {
    emitToUsers(userIds, RealtimeEventEnum.RideUpdated, payload);
  },

  toRoles: emitToRoles,
  toUsers: emitToUsers,
};

export default realtime;
