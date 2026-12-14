import {
  ClientToServerEvents,
  DRIVER_LOCATION_MIN_GAP_MS,
  DriverLocationPayload,
  LOCATION_SHARING_STATUSES,
  ServerToClientEvents,
  SOCKET_PATH,
  SocketAction,
  SocketEvent,
  socketRooms,
  UserRole,
  UserStatus,
} from '@taxi/shared';
import type { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { container } from '../container/inversify.config';
import { TYPES } from '../container/types';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { IUserRepository } from '../interfaces/repositories';
import {
  IBookingService,
  IDriverService,
  IRealtimeService,
  ITokenService,
} from '../interfaces/services';

/** How long a driver's permission to stream a ride is trusted before re-checking. */
const PERMISSION_TTL_MS = 60_000;

interface SocketData {
  user: AuthUser;
  /** Driver profile id — only for DRIVER sockets. */
  driverId: string | null;
  /** Rides this socket may stream a position for, with the time it was last verified. */
  streamable: Map<string, number>;
  /** Last accepted position, used to throttle chatty devices. */
  lastLocationAt: number;
}

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, never, SocketData>;
type AppServer = Server<ClientToServerEvents, ServerToClientEvents, never, SocketData>;

const bookingService = () => container.get<IBookingService>(TYPES.BookingService);
const driverService = () => container.get<IDriverService>(TYPES.DriverService);
const tokenService = () => container.get<ITokenService>(TYPES.TokenService);
const userRepository = () => container.get<IUserRepository>(TYPES.UserRepository);

/** Reads the bearer token from `auth.token`, falling back to the Authorization header. */
const readToken = (socket: AppSocket): string | null => {
  const fromAuth = (socket.handshake.auth as { token?: unknown } | undefined)?.token;
  if (typeof fromAuth === 'string' && fromAuth.trim()) return fromAuth.trim();

  const header = socket.handshake.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();

  return null;
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Rejects anything that isn't a plausible WGS-84 coordinate. */
const readLocation = (input: unknown): Omit<DriverLocationPayload, 'at'> | null => {
  if (!input || typeof input !== 'object') return null;
  const { bookingId, latitude, longitude, heading, speedKmph } = input as Record<string, unknown>;

  if (typeof bookingId !== 'string' || !bookingId) return null;
  if (!isFiniteNumber(latitude) || latitude < -90 || latitude > 90) return null;
  if (!isFiniteNumber(longitude) || longitude < -180 || longitude > 180) return null;

  return {
    bookingId,
    latitude,
    longitude,
    heading: isFiniteNumber(heading) ? heading : null,
    speedKmph: isFiniteNumber(speedKmph) && speedKmph >= 0 ? speedKmph : null,
  };
};

/**
 * Socket.IO gateway.
 *
 * Authentication mirrors the REST middleware exactly — same token, same
 * re-check of the account — so a socket can never outlive or outrank the
 * session that opened it. Everything a socket is allowed to see is decided by
 * the same services the HTTP routes use.
 */
export const createSocketServer = (httpServer: HttpServer): AppServer => {
  const io: AppServer = new Server(httpServer, {
    path: SOCKET_PATH,
    cors: { origin: env.corsOrigins, credentials: true },
    // Browsers behind strict proxies fall back to polling; both are fine here.
    transports: ['websocket', 'polling'],
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  io.use(async (socket, next) => {
    try {
      const token = readToken(socket);
      if (!token) return next(new Error('Authentication required'));

      const payload = tokenService().verify(token);
      const user = await userRepository().findById(payload.sub);
      if (!user) return next(new Error('This account no longer exists'));
      if (user.status === UserStatus.BLOCKED) return next(new Error('Account suspended'));

      socket.data.user = { id: user.id, email: user.email, name: user.name, role: user.role };
      socket.data.driverId = null;
      socket.data.streamable = new Map();
      socket.data.lastLocationAt = 0;

      if (user.role === UserRole.DRIVER) {
        // Resolve the driver profile once, so ride checks later are cheap.
        const driver = await driverService().getEntityByUserId(user.id);
        socket.data.driverId = driver.id;
      }

      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const { user, driverId } = socket.data;

    socket.join(socketRooms.user(user.id));
    socket.join(socketRooms.role(user.role));
    socket.emit(SocketEvent.Ready, { userId: user.id, role: user.role, driverId });

    socket.on(SocketAction.JoinBooking, (bookingId) => {
      void joinBooking(socket, bookingId);
    });

    socket.on(SocketAction.LeaveBooking, (bookingId) => {
      if (typeof bookingId !== 'string' || !bookingId) return;
      socket.leave(socketRooms.booking(bookingId));
      socket.data.streamable.delete(bookingId);
    });

    socket.on(SocketAction.PushLocation, (input) => {
      void pushLocation(socket, input);
    });
  });

  return io;
};

/**
 * Subscribes the socket to one ride's live channel.
 *
 * `getById` is the authority: it throws a 404 for anyone who may not see the
 * ride, so a guessed id reveals nothing. A driver who is actually assigned also
 * earns the right to stream their position for it.
 */
async function joinBooking(socket: AppSocket, bookingId: unknown): Promise<void> {
  if (typeof bookingId !== 'string' || !bookingId) return;

  try {
    const booking = await bookingService().getById(socket.data.user, bookingId);
    socket.join(socketRooms.booking(booking.id));

    const isAssignedDriver =
      socket.data.driverId !== null && booking.driverId === socket.data.driverId;
    if (isAssignedDriver && LOCATION_SHARING_STATUSES.includes(booking.status)) {
      socket.data.streamable.set(booking.id, Date.now());
    }
  } catch {
    socket.emit(SocketEvent.Problem, {
      action: SocketAction.JoinBooking,
      message: 'You do not have access to this ride',
    });
  }
}

/** Relays one GPS reading from the assigned driver to everyone watching the ride. */
async function pushLocation(socket: AppSocket, input: unknown): Promise<void> {
  if (socket.data.user.role !== UserRole.DRIVER) return;

  const location = readLocation(input);
  if (!location) return;

  // Drop readings that arrive faster than the agreed cadence.
  const now = Date.now();
  if (now - socket.data.lastLocationAt < DRIVER_LOCATION_MIN_GAP_MS) return;

  const verifiedAt = socket.data.streamable.get(location.bookingId);
  if (verifiedAt === undefined) return;

  // The ride may have ended since this socket was cleared for it; re-check
  // periodically so a finished or reassigned ride stops leaking positions.
  if (now - verifiedAt > PERMISSION_TTL_MS) {
    try {
      const booking = await bookingService().getById(socket.data.user, location.bookingId);
      const stillAllowed =
        booking.driverId === socket.data.driverId &&
        LOCATION_SHARING_STATUSES.includes(booking.status);
      if (!stillAllowed) {
        socket.data.streamable.delete(location.bookingId);
        return;
      }
      socket.data.streamable.set(location.bookingId, now);
    } catch {
      socket.data.streamable.delete(location.bookingId);
      return;
    }
  }

  socket.data.lastLocationAt = now;
  container.get<IRealtimeService>(TYPES.RealtimeService).publishDriverLocation({
    ...location,
    at: new Date(now).toISOString(),
  });
}
