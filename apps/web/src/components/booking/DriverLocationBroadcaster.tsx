'use client';

import { DRIVER_LOCATION_INTERVAL_MS, LOCATION_SHARING_STATUSES, SocketAction } from '@taxi/shared';
import { useEffect, useRef } from 'react';
import { useRealtime } from '@/context/realtime';
import { useActiveBooking } from '@/hooks/service-hooks/useBookingService';

/**
 * Streams the driver's position to the rider while a trip is under way.
 *
 * Mounted once for every signed-in driver rather than on a single screen, so
 * the rider keeps seeing the car move while the driver is on their earnings
 * page or checking a vehicle. Sharing is scoped tightly: it starts when a ride
 * is accepted, stops the moment it ends, and the server relays each reading
 * only to people already allowed to see that ride.
 */
export function DriverLocationBroadcaster() {
  const { socket, isConnected } = useRealtime();
  const { data: active } = useActiveBooking();
  const lastSentAt = useRef(0);

  const bookingId = active?.id;
  const sharing = !!active && LOCATION_SHARING_STATUSES.includes(active.status);

  useEffect(() => {
    if (!socket || !isConnected || !sharing || !bookingId) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    // Joining is what earns this socket the right to stream for the ride.
    socket.emit(SocketAction.JoinBooking, bookingId);
    lastSentAt.current = 0;

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        // The device fires as often as it likes; we send on our own cadence.
        const now = Date.now();
        if (now - lastSentAt.current < DRIVER_LOCATION_INTERVAL_MS) return;
        lastSentAt.current = now;

        socket.emit(SocketAction.PushLocation, {
          bookingId,
          latitude: coords.latitude,
          longitude: coords.longitude,
          heading: Number.isFinite(coords.heading) ? coords.heading : null,
          // The browser reports metres per second.
          speedKmph: Number.isFinite(coords.speed) ? (coords.speed as number) * 3.6 : null,
        });
      },
      // A refused or unavailable GPS is not an error worth interrupting a
      // driver mid-trip: the ride works exactly as it did before, without the map.
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      socket.emit(SocketAction.LeaveBooking, bookingId);
    };
  }, [socket, isConnected, sharing, bookingId]);

  return null;
}
