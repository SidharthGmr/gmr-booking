import type { DashboardParams } from '@taxi/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useDashboardStats(params: DashboardParams) {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(params),
    queryFn: () => unitOfService().DashboardService.getStats(params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}
