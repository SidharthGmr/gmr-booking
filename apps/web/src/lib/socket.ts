import { SOCKET_PATH, type ClientToServerEvents, type ServerToClientEvents } from '@taxi/shared';
import { io, type Socket } from 'socket.io-client';
import { env } from '@/config/env';

/** Typed both ways: what we listen for, and what we are allowed to send. */
export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Opens an authenticated connection to the realtime gateway.
 *
 * The token travels in the handshake rather than a query string so it stays out
 * of proxy logs. Reconnection is left on: a ride can outlast a tunnel, a lift or
 * a flaky mobile signal, and the queries keep polling in the meantime.
 */
export const createSocket = (token: string): AppSocket =>
  io(env.socketUrl, {
    path: SOCKET_PATH,
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 10_000,
    timeout: 10_000,
    // Each sign-in gets its own connection instead of reusing a cached manager.
    forceNew: true,
  });
