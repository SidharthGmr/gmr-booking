import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CreateVehicleModel, UpdateVehicleModel, VehicleFilterParams } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useCreateVehicle = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: CreateVehicleModel) => unitOfService.VehicleService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) {
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

const useGetAllVehicles = (params?: VehicleFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['VehicleService.getAll', params],
    queryFn: () => unitOfService.VehicleService.getAll(params),
    enabled,
  });
};

/** The booking form's cab picker. Active cabs only, so it is safe to offer every entry. */
const useGetVehicleOptions = (enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['VehicleService.getOptions'],
    queryFn: () => unitOfService.VehicleService.getOptions(),
    enabled,
  });
};

const useGetVehicleById = (id: number | string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['VehicleService.getById', id],
    queryFn: () => unitOfService.VehicleService.getById(id),
    enabled: enabled && !!id,
  });
};

type UpdateVehicleArgs = { id: number | string; model: UpdateVehicleModel };

const useUpdateVehicle = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: UpdateVehicleArgs) => unitOfService.VehicleService.update(id, model),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

const useDeleteVehicle = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => unitOfService.VehicleService.delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['VehicleService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

export { useCreateVehicle, useGetAllVehicles, useGetVehicleOptions, useGetVehicleById, useUpdateVehicle, useDeleteVehicle };
