'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import type { BookingFilterParams, BookingStatus } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * The React Query layer over DriverPortalService, as UI-DATA-LAYER.md prescribes:
 * screens take hooks from here and never touch unitOfService or spell a query key.
 *
 * The key strings are load-bearing. RealtimeProvider invalidates these exact keys when a
 * socket push arrives ('driver-requests' on ride:requested, and so on), which is the whole
 * realtime design - push marks stale, this layer refetches. Rename one here without
 * renaming it there and that screen silently stops reacting to pushes.
 */
export const DRIVER_PORTAL_KEYS = {
  availability: ['driver-availability'] as const,
  profile: ['driver-profile'] as const,
  activeRide: ['driver-active-ride'] as const,
  requests: ['driver-requests'] as const,
  /** Prefix-invalidated: ['driver-rides'] catches every params variation under it. */
  rides: (params: BookingFilterParams) => ['driver-rides', params] as const,
};

/* ------------------------------------------------------------------ queries */

export const useDriverAvailability = () =>
  useQuery({
    queryKey: DRIVER_PORTAL_KEYS.availability,
    queryFn: async () => (await unitOfService.DriverPortalService.getAvailability()).data.data,
  });

export const useDriverProfile = () =>
  useQuery({
    queryKey: DRIVER_PORTAL_KEYS.profile,
    queryFn: async () => (await unitOfService.DriverPortalService.getProfile()).data.data,
  });

/** Callers using the same params share one cache entry; the dashboard, the history page
 *  and the earnings screen all read through here. */
export const useDriverRides = (params: BookingFilterParams) =>
  useQuery({
    queryKey: DRIVER_PORTAL_KEYS.rides(params),
    queryFn: async () => (await unitOfService.DriverPortalService.getRides(params)).data.data,
  });

export const useDriverActiveRide = () =>
  useQuery({
    queryKey: DRIVER_PORTAL_KEYS.activeRide,
    queryFn: async () => (await unitOfService.DriverPortalService.getActiveRide()).data.data ?? null,
    // The polling stays although the socket also updates this: it is the fallback the
    // realtime layer is documented to lean on, not a leftover.
    refetchInterval: 20_000,
  });

export const useDriverRequests = (enabled: boolean) =>
  useQuery({
    queryKey: DRIVER_PORTAL_KEYS.requests,
    queryFn: async () => (await unitOfService.DriverPortalService.getRequests()).data.data ?? [],
    // Only polled when the driver is free: a driver mid-trip has no use for the feed.
    enabled,
    refetchInterval: 15_000,
  });

/* ---------------------------------------------------------------- mutations */
/* Invalidation lives in the hook so every caller settles the same caches; what a screen
 * says about a failure stays in the screen - pass onError at the mutate() call site. */

export const useSetDriverAvailability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (isOnline: boolean) => unitOfService.DriverPortalService.setAvailability({ isOnline }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.availability });
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.requests });
    },
  });
};

const useActiveRideMutation = <TVars>(mutationFn: (vars: TVars) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.activeRide });
      void queryClient.invalidateQueries({ queryKey: ['driver-rides'] });
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.requests });
    },
  });
};

export const useAdvanceRide = () =>
  useActiveRideMutation(({ rideId, status }: { rideId: number; status: BookingStatus }) =>
    unitOfService.DriverPortalService.updateRideStatus(rideId, { status })
  );

export const useCollectCash = () => useActiveRideMutation((rideId: number) => unitOfService.DriverPortalService.collectCash(rideId));

const useRequestMutation = (mutationFn: (requestId: number) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.requests });
      void queryClient.invalidateQueries({ queryKey: DRIVER_PORTAL_KEYS.activeRide });
    },
  });
};

export const useAcceptRequest = () => useRequestMutation((requestId) => unitOfService.DriverPortalService.acceptRequest(requestId));

export const useRejectRequest = () => useRequestMutation((requestId) => unitOfService.DriverPortalService.rejectRequest(requestId));
