import type {
  CreateFareRuleDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  UpdateFareRuleDto,
} from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useActiveFare() {
  return useQuery({
    queryKey: queryKeys.fares.active,
    queryFn: () => unitOfService().FareService.getActive(),
  });
}

/** Re-estimates automatically whenever both points are set. */
export function useFareEstimate(request: FareEstimateRequestDto | null) {
  return useQuery({
    queryKey: queryKeys.fares.estimate(request ?? ({} as FareEstimateRequestDto)),
    queryFn: () => unitOfService().FareService.estimate(request!),
    enabled: !!request,
    staleTime: 60_000,
  });
}

export function useFareRules(params: FareRuleListParams) {
  return useQuery({
    queryKey: queryKeys.fares.list(params),
    queryFn: () => unitOfService().FareService.list(params),
    placeholderData: keepPreviousData,
  });
}

const useInvalidateFares = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.fares.all });
};

export function useCreateFareRule() {
  const invalidate = useInvalidateFares();
  return useMutation({
    mutationFn: (dto: CreateFareRuleDto) => unitOfService().FareService.create(dto),
    onSuccess: () => {
      invalidate();
      toast.success('Fare rule created');
    },
  });
}

export function useUpdateFareRule() {
  const invalidate = useInvalidateFares();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateFareRuleDto }) =>
      unitOfService().FareService.update(id, dto),
    onSuccess: () => {
      invalidate();
      toast.success('Fare rule updated');
    },
  });
}

export function useActivateFareRule() {
  const invalidate = useInvalidateFares();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FareService.activate(id),
    onSuccess: (rule) => {
      invalidate();
      toast.success(`"${rule.name}" now prices all new rides`);
    },
  });
}

export function useDeleteFareRule() {
  const invalidate = useInvalidateFares();
  return useMutation({
    mutationFn: (id: string) => unitOfService().FareService.remove(id),
    onSuccess: () => {
      invalidate();
      toast.success('Fare rule deleted');
    },
  });
}
