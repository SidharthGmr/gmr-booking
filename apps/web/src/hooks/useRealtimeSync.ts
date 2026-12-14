'use client';

import {
  ACTIVE_BOOKING_STATUSES,
  BookingEventType,
  SocketEvent,
  UserRole,
  type BookingEventPayload,
  type IBooking,
  type RideRequestsChangedPayload,
} from '@taxi/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useRealtime } from '@/context/realtime';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from './query-keys';
import { useAuth } from './useAuth';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * Which ride events are worth interrupting someone for.
 *
 * A step you took yourself already showed a confirmation when the request
 * returned, so the socket stays quiet about it: a rider hears about the driver,
 * a driver hears about the rider, and neither is told what they just did.
 */
const shouldAnnounce = (role: UserRole, { event, booking }: BookingEventPayload): boolean => {
  if (role === UserRole.CUSTOMER) {
    if (event === BookingEventType.REQUESTED) return false;
    if (event === BookingEventType.CANCELLED) return booking.cancelledBy !== UserRole.CUSTOMER;
    return true;
  }
  if (role === UserRole.DRIVER) {
    // The driver drives every other transition themselves.
    return event === BookingEventType.CANCELLED;
  }
  // Admins watch every ride in the system — cache updates only, no toasts.
  return false;
};

/**
 * Applies realtime events to the React Query cache.
 *
 * Pushed data is written straight into the cache so screens update instantly,
 * and the matching queries are then invalidated so the server stays the final
 * word. If the socket is down, the normal polling intervals cover the gap.
 */
export function useRealtimeSync(): void {
  const { socket } = useRealtime();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const role = user?.role;

  useEffect(() => {
    if (!socket || !role) return;

    const onBooking = (payload: BookingEventPayload) => {
      const { booking, event } = payload;

      queryClient.setQueryData(queryKeys.bookings.detail(booking.id), booking);

      // The "active ride" card is the one both portals watch — keep it exact.
      const isLive = ACTIVE_BOOKING_STATUSES.includes(booking.status);
      queryClient.setQueryData<IBooking | null>(queryKeys.bookings.active, (current) => {
        if (isLive) return booking;
        // A ride that just ended clears the card, but only if it is the one shown.
        return current && current.id === booking.id ? null : current;
      });

      // Lists, driver stats and payments are derived — let them refetch.
      queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      if (event === BookingEventType.COMPLETED) {
        queryClient.invalidateQueries({ queryKey: queryKeys.payments.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.drivers.me });
        queryClient.invalidateQueries({ queryKey: queryKeys.drivers.stats });
      }
      if (event === BookingEventType.COMPLETED || event === BookingEventType.CANCELLED) {
        queryClient.invalidateQueries({ queryKey: queryKeys.drivers.all });
      }

      if (!shouldAnnounce(role, payload)) return;

      // A stable id means a repeated event replaces the toast instead of stacking.
      const options = { id: `booking:${booking.id}:${event}`, description: booking.bookingNumber };
      if (event === BookingEventType.CANCELLED) toast.error(payload.message, options);
      else if (event === BookingEventType.COMPLETED) toast.success(payload.message, options);
      else toast.info(payload.message, options);
    };

    const onRequestsChanged = async ({ bookingId, reason }: RideRequestsChangedPayload) => {
      if (role !== UserRole.DRIVER) return;

      if (reason !== 'NEW') {
        queryClient.invalidateQueries({ queryKey: queryKeys.bookings.requests });
        return;
      }

      // Refetch before announcing: the server deliberately doesn't say who may
      // see the ride, so the queue itself decides whether this driver gets it.
      try {
        const requests = await queryClient.fetchQuery({
          queryKey: queryKeys.bookings.requests,
          queryFn: () => unitOfService().BookingService.listRequests(),
          staleTime: 0,
        });
        if (requests.some((request) => request.id === bookingId)) {
          toast.info('New ride request nearby', { id: `request:${bookingId}` });
        }
      } catch {
        // Offline, unverified or simply unlucky — the dashboard keeps polling.
      }
    };

    socket.on(SocketEvent.BookingUpdated, onBooking);
    socket.on(SocketEvent.RideRequestsChanged, onRequestsChanged);

    return () => {
      socket.off(SocketEvent.BookingUpdated, onBooking);
      socket.off(SocketEvent.RideRequestsChanged, onRequestsChanged);
    };
  }, [socket, role, queryClient]);
}
