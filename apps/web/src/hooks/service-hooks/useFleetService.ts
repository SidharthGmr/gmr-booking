import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  CreateFleetBookingModel,
  FleetBookingFilterParams,
  FleetTripAction,
  UpdateFleetBookingModel,
  UpdateFleetBookingStatusModel,
} from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * The own-fleet booking desk, as React Query hooks over FleetService.
 *
 * Invalidation lives here, not in the screens. A booking write touches three views at
 * once - the day schedule, the bookings list and the returning-empty board - so every
 * mutation refreshes all three; a screen only adds its own side-effects via mutate()
 * callbacks. Cars and drivers have their own screens with their own keys and are not
 * invalidated from here: a booking never changes a car.
 */

const BOOKING_KEYS = {
  bookings: ['FleetService.getBookings'] as const,
  booking: ['FleetService.getBookingById'] as const,
  schedule: ['FleetService.getSchedule'] as const,
  returningEmpty: ['FleetService.getReturningEmpty'] as const,
};

export function useFleetBookings(params?: FleetBookingFilterParams) {
  return useQuery({
    queryKey: [...BOOKING_KEYS.bookings, params],
    queryFn: async () => (await unitOfService.FleetService.getBookings(params)).data.data,
  });
}

/**
 * One booking, for the edit page.
 *
 * The list cannot stand in for this: an edit page can be opened by its URL, in a new tab or
 * after a reload, with no list in the cache to read from.
 */
export function useFleetBooking(id: number | null) {
  return useQuery({
    queryKey: [...BOOKING_KEYS.booking, id],
    enabled: Number.isFinite(id) && (id ?? 0) > 0,
    queryFn: async () => (await unitOfService.FleetService.getBookingById(id!)).data.data,
  });
}

export function useFleetSchedule(date: string | null) {
  return useQuery({
    queryKey: [...BOOKING_KEYS.schedule, date],
    enabled: Boolean(date),
    queryFn: async () => (await unitOfService.FleetService.getSchedule(date!)).data.data,
    // Drivers move trips along from their phones; the wall chart should follow without a reload.
    refetchInterval: 30_000,
  });
}

export function useFleetAvailability(query: { date: string; isFullDay?: boolean; startTime?: string; endTime?: string } | null) {
  return useQuery({
    queryKey: ['FleetService.getAvailability', query],
    enabled: Boolean(query),
    queryFn: async () => (await unitOfService.FleetService.getAvailability(query!)).data.data,
  });
}

export function useReturningEmpty() {
  return useQuery({
    queryKey: [...BOOKING_KEYS.returningEmpty],
    queryFn: async () => (await unitOfService.FleetService.getReturningEmpty()).data.data,
    refetchInterval: 30_000,
  });
}

/** Active fleet cars, for the booking form's car picker. The cars screen has its own key. */
export function useFleetCarOptions() {
  return useQuery({
    queryKey: ['FleetService.getCars', 'options'],
    queryFn: async () => (await unitOfService.FleetService.getCars({ showAllRecords: true, isActive: true })).data.data,
    staleTime: 5 * 60_000,
  });
}

/** Active fleet drivers, for the booking form's driver picker. */
export function useFleetDriverOptions() {
  return useQuery({
    queryKey: ['FleetService.getDrivers', 'options'],
    queryFn: async () => (await unitOfService.FleetService.getDrivers({ showAllRecords: true, isActive: true })).data.data,
    staleTime: 5 * 60_000,
  });
}

function useInvalidateBookingViews() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.bookings });
    void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.schedule });
    void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.returningEmpty });
    // The edit page reads this one; without it, saving and reopening shows the old values.
    void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.booking });
  };
}

export function useCreateFleetBooking() {
  const invalidate = useInvalidateBookingViews();
  return useMutation({
    mutationFn: async (model: CreateFleetBookingModel) => (await unitOfService.FleetService.createBooking(model)).data.data,
    onSuccess: invalidate,
  });
}

export function useUpdateFleetBooking() {
  const invalidate = useInvalidateBookingViews();
  return useMutation({
    mutationFn: async ({ id, model }: { id: number; model: UpdateFleetBookingModel }) =>
      (await unitOfService.FleetService.updateBooking(id, model)).data.data,
    onSuccess: invalidate,
  });
}

export function useSetFleetBookingStatus() {
  const invalidate = useInvalidateBookingViews();
  return useMutation({
    mutationFn: async ({ id, model }: { id: number; model: UpdateFleetBookingStatusModel }) =>
      (await unitOfService.FleetService.setBookingStatus(id, model.status, model.cancellationReason ?? undefined)).data.data,
    onSuccess: invalidate,
  });
}

export function useRotateTripToken() {
  const invalidate = useInvalidateBookingViews();
  return useMutation({
    mutationFn: async (id: number) => (await unitOfService.FleetService.rotateTripToken(id)).data.data,
    onSuccess: invalidate,
  });
}

export function useMarkBackAtBase() {
  const invalidate = useInvalidateBookingViews();
  return useMutation({
    mutationFn: async (id: number) => (await unitOfService.FleetService.markBackAtBase(id)).data.data,
    onSuccess: invalidate,
  });
}

/** The reversed, pre-filled return leg of a one-way trip - fetched when the office clicks "Book return customer". */
export function useReturnLegDraft() {
  return useMutation({
    mutationFn: async (id: number) => (await unitOfService.FleetService.getReturnLegDraft(id)).data.data,
  });
}

/* ------------------------------------------------------------------ trip link */

const tripKey = (token: string) => ['FleetService.getTrip', token];

/**
 * The driver's view of their trip, by link token. Polls while open: the office may edit
 * the booking or issue a new link while the driver has the page up.
 */
export function useFleetTrip(token: string) {
  return useQuery({
    queryKey: tripKey(token),
    enabled: token.length > 0,
    queryFn: async () => (await unitOfService.FleetService.getTrip(token)).data.data,
    refetchInterval: 20_000,
    retry: false,
  });
}

export function useFleetTripAction(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: FleetTripAction) => (await unitOfService.FleetService.applyTripAction(token, action)).data.data,
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKey(token), trip);
    },
  });
}
