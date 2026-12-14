import type {
  DriverListParams,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerifyDriverDto,
} from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useMyDriverProfile() {
  return useQuery({
    queryKey: queryKeys.drivers.me,
    queryFn: () => unitOfService().DriverService.getMe(),
  });
}

export function useDriverStats() {
  return useQuery({
    queryKey: queryKeys.drivers.stats,
    queryFn: () => unitOfService().DriverService.getStats(),
    refetchInterval: 30_000,
  });
}

export function useUpdateDriverProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateDriverProfileDto) => unitOfService().DriverService.updateMe(dto),
    onSuccess: (driver) => {
      qc.setQueryData(queryKeys.drivers.me, driver);
      qc.invalidateQueries({ queryKey: queryKeys.auth.me });
      toast.success(
        driver.verificationStatus === 'PENDING'
          ? 'Licence updated — it will be re-verified by our team'
          : 'Driver profile updated',
      );
    },
  });
}

export function useUpdateAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateAvailabilityDto) => unitOfService().DriverService.updateAvailability(dto),
    onSuccess: (driver) => {
      qc.setQueryData(queryKeys.drivers.me, driver);
      qc.invalidateQueries({ queryKey: queryKeys.bookings.requests });
      toast.success(
        driver.availability?.status === 'ONLINE'
          ? "You're online — ride requests will appear here"
          : "You're offline",
      );
    },
  });
}

export function useDrivers(params: DriverListParams) {
  return useQuery({
    queryKey: queryKeys.drivers.list(params),
    queryFn: () => unitOfService().DriverService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useDriver(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.drivers.detail(id ?? ''),
    queryFn: () => unitOfService().DriverService.getById(id!),
    enabled: !!id,
  });
}

export function useVerifyDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: VerifyDriverDto }) =>
      unitOfService().DriverService.verify(id, dto),
    onSuccess: (driver) => {
      qc.invalidateQueries({ queryKey: queryKeys.drivers.all });
      toast.success(
        driver.verificationStatus === 'VERIFIED'
          ? `${driver.user.name} is verified and can start driving`
          : `${driver.user.name}'s application was rejected`,
      );
    },
  });
}
