import config from '@/config';
import { io, type Socket } from 'socket.io-client';

/**
 * The browser's single connection to the API's realtime gateway.
 *
 * One socket per tab, held at module scope rather than in React state: the provider mounts
 * once but React may re-render it freely, and a socket created in a render would leave a
 * trail of half-open connections behind it.
 *
 * The connection is authenticated the same way every REST call is - the clientId gate plus
 * the access token out of localStorage. `auth` is a function rather than an object on
 * purpose: socket.io calls it again on every reconnect, so after the token refresher has
 * swapped the stored token the next attempt carries the new one without anyone wiring that
 * up. That is also the whole recovery path for an expired token: the server refuses the
 * handshake, socket.io retries with backoff, and by then the token is fresh.
 */

let socket: Socket | null = null;

const readToken = (): string => (typeof window === 'undefined' ? '' : localStorage.getItem('at') || '');

/** The API serves websockets on its own origin; the REST base URL is that origin plus a path. */
const socketUrl = (): string => {
  const base = config.socketUrl || config.apiBaseUrl;
  if (!base) return '';
  try {
    return new URL(base).origin;
  } catch {
    return base.replace(/\/$/, '');
  }
};

export const getSocket = (): Socket | null => {
  if (typeof window === 'undefined') return null;

  const url = socketUrl();
  if (!url) return null;

  if (!socket) {
    socket = io(url, {
      path: '/socket.io',
      // Nothing connects until the provider says the user is signed in, so a visitor on a
      // public page never opens a socket.
      autoConnect: false,
      transports: ['polling', 'websocket'],
      auth: (callback) => callback({ token: readToken(), clientId: config.clientId }),
      // Keep trying: a driver loses signal in a basement and must come back online on their
      // own, without reloading the app. The ceiling stops a server outage from turning into
      // a reconnect storm.
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 10_000,
      timeout: 10_000,
      withCredentials: false,
    });
  }

  return socket;
};

/** Called on sign-out: a socket left open would keep delivering to the next person at this browser. */
export const closeSocket = (): void => {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
};
