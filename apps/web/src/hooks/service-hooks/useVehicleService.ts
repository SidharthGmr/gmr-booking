import type { CreateVehicleDto, UpdateVehicleDto, VehicleListParams } from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

const useInvalidateVehicles = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.vehicles.all });
    qc.invalidateQueries({ queryKey: queryKeys.drivers.me });
  };
};

export function useMyVehicles() {
  return useQuery({
    queryKey: queryKeys.vehicles.mine,
    queryFn: () => unitOfService().VehicleService.listMine(),
  });
}

export function useVehicles(params: VehicleListParams) {
  return useQuery({
    queryKey: queryKeys.vehicles.list(params),
    queryFn: () => unitOfService().VehicleService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: (dto: CreateVehicleDto) => unitOfService().VehicleService.create(dto),
    onSuccess: (v) => {
      invalidate();
      toast.success(`${v.make} ${v.model} added`);
    },
  });
}

export function useUpdateVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateVehicleDto }) =>
      unitOfService().VehicleService.update(id, dto),
    onSuccess: () => {
      invalidate();
      toast.success('Vehicle updated');
    },
  });
}

export function useActivateVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: (id: string) => unitOfService().VehicleService.activate(id),
    onSuccess: (v) => {
      invalidate();
      toast.success(`${v.make} ${v.model} is now your active vehicle`);
    },
  });
}

export function useDeleteVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: (id: string) => unitOfService().VehicleService.remove(id),
    onSuccess: () => {
      invalidate();
      toast.success('Vehicle removed');
    },
  });
}
