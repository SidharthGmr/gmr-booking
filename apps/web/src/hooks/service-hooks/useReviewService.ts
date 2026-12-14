import type { CreateReviewDto, ReviewListParams } from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateReviewDto) => unitOfService().ReviewService.create(dto),
    onSuccess: (review) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings.detail(review.bookingId) });
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      toast.success('Thanks for your feedback!');
    },
  });
}

export function useMyReviews(params: ReviewListParams) {
  return useQuery({
    queryKey: queryKeys.reviews.mine(params),
    queryFn: () => unitOfService().ReviewService.listMine(params),
    placeholderData: keepPreviousData,
  });
}

export function useMyRatingSummary() {
  return useQuery({
    queryKey: queryKeys.reviews.summary,
    queryFn: () => unitOfService().ReviewService.mySummary(),
  });
}

export function useReviews(params: ReviewListParams) {
  return useQuery({
    queryKey: queryKeys.reviews.list(params),
    queryFn: () => unitOfService().ReviewService.listAll(params),
    placeholderData: keepPreviousData,
  });
}
