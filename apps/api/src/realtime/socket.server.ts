import { timingSafeEqual } from 'crypto';
import type { Server as HttpServer } from 'http';
import { Server, type Socket } from 'socket.io';
import { RealtimeEventEnum, roleRoom, userRoom } from '@cms/types';

import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import env, { isLocalMode } from '../config/env';
import type IUnitOfService from '../services/interfaces/iunitof.service';
import { ACCESS_TOKEN_TYPE, verifySessionToken } from '../utils/token.util';
import logger from '../utils/logger';
import { attachRealtimeServer, detachRealtimeServer } from './realtime.gateway';

/**
 * The websocket side of the API.
 *
 * A socket is held open for minutes or hours, so it is authenticated exactly as hard as a
 * REST call is: the same clientId gate, the same access token, and the same UserSession
 * lookup - a token whose session was revoked by a logout is refused here too, rather than
 * leaving a signed-out browser quietly receiving another person's rides.
 *
 * Authentication happens once, at the handshake. The client sends the token again on every
 * reconnect, which is also how an expired token is replaced: socket.io reconnects on its own,
 * and the browser reads the refreshed token out of storage at that moment.
 */

interface SocketIdentity {
  userId: string;
  role: string;
  sessionId: string;
}

/** Constant-time compare, for the same reason clientid.middleware uses one. */
const matches = (candidate: string, expected: string): boolean => {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

const firstValue = (value: string | string[] | undefined): string => (Array.isArray(value) ? (value[0] ?? '') : (value ?? ''));

/** The token may arrive in `auth` (browsers) or as an Authorization header (tooling). */
const readToken = (socket: Socket): string => {
  const fromAuth = (socket.handshake.auth as { token?: unknown } | undefined)?.token;
  if (typeof fromAuth === 'string' && fromAuth.trim()) return fromAuth.replace(/^Bearer\s+/i, '').trim();

  const header = firstValue(socket.handshake.headers.authorization);
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
};

const readClientId = (socket: Socket): string => {
  const fromAuth = (socket.handshake.auth as { clientId?: unknown } | undefined)?.clientId;
  if (typeof fromAuth === 'string' && fromAuth) return fromAuth;
  return firstValue(socket.handshake.headers['clientid'] as string | string[] | undefined);
};

const authenticate = async (socket: Socket): Promise<SocketIdentity> => {
  if (!isLocalMode) {
    const clientId = readClientId(socket);
    if (!clientId || !matches(clientId, env.CLIENT_ID)) {
      throw new Error('Invalid or missing ClientId');
    }
  }

  const token = readToken(socket);
  if (!token) throw new Error('Token missing');

  const decoded = verifySessionToken(token);
  if (decoded.type !== ACCESS_TOKEN_TYPE) throw new Error('Invalid or expired token');

  const sessionId = decoded.sid;
  const userId = decoded.userId;
  if (!sessionId || !userId) throw new Error('Session is no longer valid');

  // The same check the REST middleware makes: a revoked session must not hold a socket open.
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const session = await unitOfService.UserSession.validateAccessToken(sessionId, token);
  if (!session) throw new Error('Session has expired or been revoked');

  return { userId, role: String(decoded.role ?? ''), sessionId };
};

export const createRealtimeServer = (httpServer: HttpServer): Server => {
  const allowedOrigins = env.CORS_ORIGINS;
  const allowAnyOrigin = allowedOrigins.includes('*');

  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin(origin, callback) {
        if (!origin || allowAnyOrigin) return callback(null, true);
        if (allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);

        logger.warn('socket cors rejected', { origin });
        return callback(null, false);
      },
      credentials: true,
    },
    // Polling first, then an upgrade: a proxy that will not carry websockets still works,
    // just with a little more latency, instead of the client failing to connect at all.
    transports: ['polling', 'websocket'],
    // A dead connection must be noticed and reconnected rather than left looking live;
    // these are a little tighter than the defaults because a driver's phone changes
    // networks constantly.
    pingInterval: 20_000,
    pingTimeout: 20_000,
  });

  io.use((socket, next) => {
    authenticate(socket)
      .then((identity) => {
        socket.data.identity = identity;
        next();
      })
      .catch((error: Error) => {
        logger.warn('socket auth rejected', { reason: error.message });
        // The client reads this message; it is deliberately the same vague wording the
        // REST gate uses rather than naming which check failed.
        next(new Error('Unauthorized'));
      });
  });

  io.on('connection', (socket) => {
    const { userId, role } = socket.data.identity as SocketIdentity;

    // One room per person - every emit in this app is addressed to people - plus one per
    // role, so "tell the back office" needs no user lookup.
    void socket.join(userRoom(userId));
    if (role) void socket.join(roleRoom(role));

    logger.info('socket connected', { userId, role, socketId: socket.id });
    socket.emit(RealtimeEventEnum.Ready, { userId, role });

    socket.on('disconnect', (reason) => {
      logger.info('socket disconnected', { userId, socketId: socket.id, reason });
    });
  });

  attachRealtimeServer(io);
  return io;
};

export const closeRealtimeServer = async (io: Server): Promise<void> => {
  detachRealtimeServer();
  await new Promise<void>((resolve) => io.close(() => resolve()));
};
