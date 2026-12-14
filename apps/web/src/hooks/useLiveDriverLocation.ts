'use client';

import {
  DRIVER_LOCATION_TTL_MS,
  SocketAction,
  SocketEvent,
  type DriverLocationPayload,
} from '@taxi/shared';
import { useEffect, useState } from 'react';
import { useRealtime } from '@/context/realtime';

/**
 * Subscribes to one ride's live channel and returns the driver's last position.
 *
 * Positions are never stored server-side, so there is nothing to fetch on load:
 * the marker appears with the first reading and disappears again once the
 * readings stop, which is honest about what we actually know.
 */
export function useLiveDriverLocation(
  bookingId: string | undefined,
  enabled = true,
): DriverLocationPayload | null {
  const { socket, isConnected } = useRealtime();
  const [location, setLocation] = useState<DriverLocationPayload | null>(null);

  useEffect(() => {
    setLocation(null);
    if (!socket || !isConnected || !enabled || !bookingId) return;

    socket.emit(SocketAction.JoinBooking, bookingId);

    const onLocation = (payload: DriverLocationPayload) => {
      if (payload.bookingId === bookingId) setLocation(payload);
    };
    socket.on(SocketEvent.DriverLocation, onLocation);

    return () => {
      socket.off(SocketEvent.DriverLocation, onLocation);
      socket.emit(SocketAction.LeaveBooking, bookingId);
      setLocation(null);
    };
  }, [socket, isConnected, enabled, bookingId]);

  // Drop a position the moment it goes stale, rather than showing a car that
  // stopped reporting ten minutes ago as if it were still moving.
  useEffect(() => {
    if (!location) return;
    const age = Date.now() - new Date(location.at).getTime();
    const timer = setTimeout(
      () => setLocation((current) => (current === location ? null : current)),
      Math.max(DRIVER_LOCATION_TTL_MS - age, 0),
    );
    return () => clearTimeout(timer);
  }, [location]);

  return location;
}
