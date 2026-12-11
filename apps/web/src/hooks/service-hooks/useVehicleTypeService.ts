import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CreateVehicleTypeModel, UpdateVehicleTypeModel, VehicleTypeFilterParams } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useCreateVehicleType = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: CreateVehicleTypeModel) => unitOfService.VehicleTypeService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) {
        queryClient.invalidateQueries({ queryKey: ['VehicleTypeService.getAll'] });
      }
    },
    onError: (error) => error,
  });
};

const useGetAllVehicleTypes = (params?: VehicleTypeFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['VehicleTypeService.getAll', params],
    queryFn: () => unitOfService.VehicleTypeService.getAll(params),
    enabled,
  });
};

const useGetVehicleTypeById = (id: number | string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['VehicleTypeService.getById', id],
    queryFn: () => unitOfService.VehicleTypeService.getById(id),
    enabled: enabled && !!id,
  });
};

type UpdateVehicleTypeArgs = { id: number | string; model: UpdateVehicleTypeModel };

const useUpdateVehicleType = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: UpdateVehicleTypeArgs) => unitOfService.VehicleTypeService.update(id, model),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['VehicleTypeService.getAll'] });
      }
    },
    onError: (error) => error,
  });
};

const useDeleteVehicleType = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => unitOfService.VehicleTypeService.delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['VehicleTypeService.getAll'] });
      }
    },
    onError: (error) => error,
  });
};

export { useCreateVehicleType, useGetAllVehicleTypes, useGetVehicleTypeById, useUpdateVehicleType, useDeleteVehicleType };
