import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useQuery } from '@tanstack/react-query';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/**
 * Everything the admin landing page shows, in one call: booking, driver, fleet, payment and
 * review counts plus the 14-day activity series. One query, so the page has one loading state
 * and one retry, and a 60s staleTime so flicking between admin screens does not re-count the
 * whole database each time.
 */
const useAdminDashboard = () => {
  return useQuery({
    queryKey: ['TaxiAdminService.getDashboard'],
    queryFn: () => unitOfService.TaxiAdminService.getDashboard(),
    staleTime: 60_000,
  });
};

export { useAdminDashboard };
