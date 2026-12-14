import type { ICoordinates } from '@taxi/shared';
import { useQuery } from '@tanstack/react-query';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * Drivable road routes between two points, best first, alternatives after.
 * Returns an empty list when routing is unavailable, so maps can fall back
 * to a straight line instead of failing.
 */
export function useRoadRoutes(pickup?: ICoordinates | null, dropoff?: ICoordinates | null) {
  return useQuery({
    queryKey: [
      'routing',
      'routes',
      pickup ? `${pickup.latitude},${pickup.longitude}` : null,
      dropoff ? `${dropoff.latitude},${dropoff.longitude}` : null,
    ],
    queryFn: () => unitOfService().RoutingService.routes(pickup!, dropoff!),
    enabled: !!pickup && !!dropoff,
    staleTime: 10 * 60_000,
    retry: false,
  });
}
