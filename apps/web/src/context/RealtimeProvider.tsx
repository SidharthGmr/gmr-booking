'use client';

import { toast } from '@/components/ui/use-toast';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { NOTIFICATION_COUNT_KEY, NOTIFICATION_LIST_KEY } from '@/hooks/service-hooks/useNotificationService';
import { playAcceptedChime, startIncomingAlarm, stopIncomingAlarm } from '@/lib/ride-alert';
import { closeSocket, getSocket } from '@/lib/socket';
import { RealtimeEventEnum, Roles, type RealtimeNotificationPayload, type RideRequestedPayload, type RideUpdatedPayload } from '@cms/types';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

/**
 * Turns the API's push events into cache invalidations and a toast.
 *
 * Deliberately thin: nothing here puts server data into a screen. A push says "this changed"
 * and names the query that is now stale; React Query refetches it through the normal service
 * layer, with the normal auth and the normal error handling. So a dropped or duplicated
 * socket message can never leave a rider looking at something the API disagrees with - the
 * worst case is one wasted refetch.
 *
 * The polling on those queries is left in place as the fallback. A driver in a tunnel, a
 * proxy that eats websockets, a serverless API that cannot hold a connection at all: in every
 * one of those the screen still updates, just a few seconds later.
 */

export default function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, isAuthenticated } = useGetCurrentUser();
  const queryClient = useQueryClient();

  const role = (currentUser as unknown as { role?: string } | undefined)?.role ?? '';
  // Handlers read the live role without the effect re-subscribing every time the session
  // object is replaced, which it is on each silent token refresh.
  const roleRef = useRef(role);
  roleRef.current = role;

  useEffect(() => {
    if (!isAuthenticated) {
      closeSocket();
      return;
    }

    const socket = getSocket();
    if (!socket) return;

    const invalidate = (key: unknown[]) => void queryClient.invalidateQueries({ queryKey: key });

    /** The bell, wherever it is rendered. */
    const refreshNotifications = () => {
      invalidate([NOTIFICATION_COUNT_KEY]);
      invalidate([NOTIFICATION_LIST_KEY]);
    };

    const onNotification = (payload: RealtimeNotificationPayload) => {
      refreshNotifications();
      toast({ title: payload.title, description: payload.message });
    };

    /** A new open booking. Only drivers are in this room, but the guard keeps it honest. */
    const onRideRequested = (payload: RideRequestedPayload) => {
      invalidate(['driver-requests']);
      // Starts the alarm; the driver dashboard decides when it stops, from the request
      // list itself - so accepting, declining or the request expiring all silence it.
      startIncomingAlarm();
      toast({
        variant: 'success',
        title: 'New ride request',
        description: payload.pickupAddress ? `${payload.vehicleTypeName} from ${payload.pickupAddress}` : `${payload.vehicleTypeName} - first to accept drives`,
      });
    };

    const onRideUpdated = (payload: RideUpdatedPayload) => {
      const currentRole = roleRef.current;

      // Every audience refetches only what it actually shows, so an admin watching the
      // bookings table does not pull a rider's active-ride endpoint and vice versa.
      if (currentRole === Roles.DRIVER) {
        invalidate(['driver-active-ride']);
        invalidate(['driver-requests']);
        invalidate(['driver-rides']);
        invalidate(['driver-availability']);
      } else if (currentRole === Roles.CUSTOMER || currentRole === Roles.USER) {
        invalidate(['RideService.getActive']);
        invalidate(['RideService.getMine']);
        invalidate(['RideService.getById', payload.bookingId]);
      } else {
        invalidate(['BookingService.getAll']);
        invalidate(['BookingService.getSummary']);
        invalidate(['BookingService.getById', payload.bookingId]);
      }

      // The rider is the one waiting on the kerb, so their copy is the one that gets a
      // sound; the office sees it in the table and on the bell.
      if (payload.event === 'ACCEPTED' && (currentRole === Roles.CUSTOMER || currentRole === Roles.USER)) {
        playAcceptedChime();
        const cab = payload.registrationNumber ? ` (${payload.registrationNumber})` : '';
        toast({
          variant: 'success',
          title: 'Driver on the way',
          description: `${payload.driverName ?? 'Your driver'}${cab} accepted ride ${payload.bookingNumber}.`,
        });
      }
    };

    socket.on(RealtimeEventEnum.NotificationNew, onNotification);
    socket.on(RealtimeEventEnum.RideRequested, onRideRequested);
    socket.on(RealtimeEventEnum.RideUpdated, onRideUpdated);

    // Anything could have happened while the socket was down, so a reconnect refetches
    // rather than trusting what is on screen.
    const onReconnect = () => {
      refreshNotifications();
      invalidate(['driver-requests']);
      invalidate(['driver-active-ride']);
      invalidate(['RideService.getActive']);
    };
    socket.io.on('reconnect', onReconnect);

    if (!socket.connected) socket.connect();

    return () => {
      socket.off(RealtimeEventEnum.NotificationNew, onNotification);
      socket.off(RealtimeEventEnum.RideRequested, onRideRequested);
      socket.off(RealtimeEventEnum.RideUpdated, onRideUpdated);
      socket.io.off('reconnect', onReconnect);
    };
  }, [isAuthenticated, queryClient]);

  // Signing out must drop the connection: the next person at this browser would otherwise
  // inherit a socket bound to the previous session's rooms.
  useEffect(
    () => () => {
      stopIncomingAlarm();
      closeSocket();
    },
    []
  );

  return <>{children}</>;
}
