import type { ICoordinates } from '@taxi/shared';
import { useQuery } from '@tanstack/react-query';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useDebouncedValue } from '../useDebouncedValue';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function usePlaceSearch(query: string, near?: ICoordinates) {
  const debounced = useDebouncedValue(query.trim(), 500);
  return useQuery({
    queryKey: ['geocode', 'search', debounced],
    queryFn: () => unitOfService().GeocodingService.search(debounced, near),
    enabled: debounced.length >= 3,
    staleTime: 10 * 60_000,
    retry: false,
  });
}
