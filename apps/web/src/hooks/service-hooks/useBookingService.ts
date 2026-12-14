import {
  ACTIVE_BOOKING_STATUSES,
  LIVE_FALLBACK_POLL_MS,
  LIVE_POLL_MS,
  type BookingListParams,
  type CancelBookingDto,
  type CreateBookingDto,
  type IBooking,
  type UpdateBookingStatusDto,
} from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useRealtime } from '@/context/realtime';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * Sockets push every ride change, so polling drops to a slow safety net while
 * one is connected — and goes straight back to the old cadence if it drops.
 */
const useLivePollMs = () => (useRealtime().isConnected ? LIVE_FALLBACK_POLL_MS : LIVE_POLL_MS);

const isLive = (b: IBooking | null | undefined) => !!b && ACTIVE_BOOKING_STATUSES.includes(b.status);

const useInvalidateBookings = () => {
  const qc = useQueryClient();
  return (booking?: IBooking) => {
    qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
    qc.invalidateQueries({ queryKey: queryKeys.drivers.me });
    qc.invalidateQueries({ queryKey: queryKeys.drivers.stats });
    qc.invalidateQueries({ queryKey: queryKeys.payments.all });
    if (booking) qc.setQueryData(queryKeys.bookings.detail(booking.id), booking);
  };
};

// ── Customer ──────────────────────────────────────────────

export function useCreateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (dto: CreateBookingDto) => unitOfService().BookingService.create(dto),
    onSuccess: (booking) => {
      invalidate(booking);
      toast.success('Ride requested — finding a driver near you');
    },
  });
}

export function useMyBookings(params: BookingListParams) {
  return useQuery({
    queryKey: queryKeys.bookings.mine(params),
    queryFn: () => unitOfService().BookingService.listMine(params),
    placeholderData: keepPreviousData,
  });
}

export function useCancelBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CancelBookingDto }) =>
      unitOfService().BookingService.cancel(id, dto),
    onSuccess: (booking) => {
      invalidate(booking);
      toast.success('Ride cancelled');
    },
  });
}

// ── Shared ────────────────────────────────────────────────

export function useActiveBooking(enabled = true) {
  const pollMs = useLivePollMs();
  return useQuery({
    queryKey: queryKeys.bookings.active,
    queryFn: () => unitOfService().BookingService.getActive(),
    enabled,
    refetchInterval: pollMs,
    staleTime: 0,
  });
}

export function useBooking(id: string | undefined) {
  const pollMs = useLivePollMs();
  return useQuery({
    queryKey: queryKeys.bookings.detail(id ?? ''),
    queryFn: () => unitOfService().BookingService.getById(id!),
    enabled: !!id,
    refetchInterval: (query) => (isLive(query.state.data) ? pollMs : false),
  });
}

// ── Driver ────────────────────────────────────────────────

export function useRideRequests(enabled: boolean) {
  const pollMs = useLivePollMs();
  return useQuery({
    queryKey: queryKeys.bookings.requests,
    queryFn: () => unitOfService().BookingService.listRequests(),
    enabled,
    refetchInterval: enabled ? pollMs : false,
    staleTime: 0,
  });
}

export function useDriverBookings(params: BookingListParams) {
  return useQuery({
    queryKey: queryKeys.bookings.driver(params),
    queryFn: () => unitOfService().BookingService.listForDriver(params),
    placeholderData: keepPreviousData,
  });
}

export function useAcceptBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (id: string) => unitOfService().BookingService.accept(id),
    onSuccess: (booking) => {
      invalidate(booking);
      toast.success(`Ride accepted — pick up ${booking.customer.name.split(' ')[0]}`);
    },
    onError: () => invalidate(),
  });
}

export function useRejectBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unitOfService().BookingService.reject(id),
    onMutate: async (id) => {
      // Optimistically hide the declined request.
      await qc.cancelQueries({ queryKey: queryKeys.bookings.requests });
      qc.setQueryData<IBooking[]>(queryKeys.bookings.requests, (old) => old?.filter((b) => b.id !== id));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.bookings.requests }),
  });
}

export function useUpdateBookingStatus() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateBookingStatusDto }) =>
      unitOfService().BookingService.updateStatus(id, dto),
    onSuccess: (booking) => {
      invalidate(booking);
      const messages: Record<string, string> = {
        ARRIVED: 'Customer notified that you have arrived',
        STARTED: 'Trip started — drive safe!',
        COMPLETED: 'Trip completed. Remember to collect the cash fare.',
      };
      toast.success(messages[booking.status] ?? 'Ride updated');
    },
  });
}

// ── Admin ─────────────────────────────────────────────────

export function useAllBookings(params: BookingListParams) {
  return useQuery({
    queryKey: queryKeys.bookings.list(params),
    queryFn: () => unitOfService().BookingService.listAll(params),
    placeholderData: keepPreviousData,
  });
}
