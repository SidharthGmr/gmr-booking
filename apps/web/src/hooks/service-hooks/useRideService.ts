import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  BookingDto,
  BookingFilterParams,
  CancelBookingModel,
  CreateReviewModel,
  CreateRideBookingModel,
  FareEstimateModel,
  PaymentFilterParams,
} from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * The rider's booking lifecycle, as React Query hooks over RideService.
 *
 * Invalidation lives here, not in the screens: booking, cancelling and reviewing each name
 * the queries they stale, so a screen can never forget one. Components add their own
 * side-effects (toasts, error copy) through the callbacks `mutate()` takes at the call site.
 */

/** A quote for the chosen points. Pass null until both ends are picked. */
const useFareEstimate = (model: FareEstimateModel | null) => {
  return useQuery({
    queryKey: ['RideService.estimate', model?.pickupLatitude, model?.pickupLongitude, model?.dropLatitude, model?.dropLongitude],
    queryFn: async () => (await unitOfService.RideService.estimate(model as FareEstimateModel)).data.data,
    enabled: !!model,
  });
};

/** The ride the rider is on or waiting for; null when there is none. Polls while mounted. */
const useActiveRide = () => {
  return useQuery({
    queryKey: ['RideService.getActive'],
    queryFn: async () => (await unitOfService.RideService.getActive()).data.data ?? null,
    refetchInterval: 15_000,
  });
};

const useMyRides = (params: BookingFilterParams = { page: 1, recordPerPage: 50 }) => {
  return useQuery({
    queryKey: ['RideService.getMine', params],
    queryFn: async () => (await unitOfService.RideService.getMine(params)).data.data,
  });
};

/** One ride in full. `live` keeps it polling so status changes arrive on their own. */
const useRide = (bookingId: number, live = false) => {
  return useQuery({
    queryKey: ['RideService.getById', bookingId],
    queryFn: async () => (await unitOfService.RideService.getById(bookingId)).data.data as BookingDto,
    enabled: Number.isFinite(bookingId),
    refetchInterval: live ? 15_000 : false,
  });
};

const useMyPayments = (params: PaymentFilterParams = { page: 1, recordPerPage: 50 }) => {
  return useQuery({
    queryKey: ['RideService.getMyPayments', params],
    queryFn: async () => (await unitOfService.RideService.getMyPayments(params)).data.data,
  });
};

const useBookRide = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (model: CreateRideBookingModel) => (await unitOfService.RideService.book(model)).data.data as BookingDto,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['RideService.getActive'] });
      void queryClient.invalidateQueries({ queryKey: ['RideService.getMine'] });
    },
  });
};

const useCancelRide = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookingId, model }: { bookingId: number; model: CancelBookingModel }) =>
      (await unitOfService.RideService.cancel(bookingId, model)).data.data as BookingDto,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['RideService.getById', variables.bookingId] });
      void queryClient.invalidateQueries({ queryKey: ['RideService.getActive'] });
      void queryClient.invalidateQueries({ queryKey: ['RideService.getMine'] });
    },
  });
};

const useSubmitReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (model: CreateReviewModel) => (await unitOfService.RideService.review(model)).data.data,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['RideService.getById', variables.bookingId] });
      void queryClient.invalidateQueries({ queryKey: ['RideService.getMine'] });
    },
  });
};

export { useActiveRide, useBookRide, useCancelRide, useFareEstimate, useMyPayments, useMyRides, useRide, useSubmitReview };
