import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CreateDriverModel, DriverFilterParams, UpdateDriverModel } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useCreateDriver = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: CreateDriverModel) => unitOfService.DriverService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) {
        queryClient.invalidateQueries({ queryKey: ['DriverService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['DriverService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

const useGetAllDrivers = (params?: DriverFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['DriverService.getAll', params],
    queryFn: () => unitOfService.DriverService.getAll(params),
    enabled,
  });
};

/** The booking form's driver picker. Cached on its own key: it is read on every booking edit. */
const useGetDriverOptions = (enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['DriverService.getOptions'],
    queryFn: () => unitOfService.DriverService.getOptions(),
    enabled,
  });
};

const useGetDriverById = (id: number | string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['DriverService.getById', id],
    queryFn: () => unitOfService.DriverService.getById(id),
    enabled: enabled && !!id,
  });
};

type UpdateDriverArgs = { id: number | string; model: UpdateDriverModel };

const useUpdateDriver = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, model }: UpdateDriverArgs) => unitOfService.DriverService.update(id, model),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['DriverService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['DriverService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

const useDeleteDriver = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => unitOfService.DriverService.delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) {
        queryClient.invalidateQueries({ queryKey: ['DriverService.getAll'] });
        queryClient.invalidateQueries({ queryKey: ['DriverService.getOptions'] });
      }
    },
    onError: (error) => error,
  });
};

export { useCreateDriver, useGetAllDrivers, useGetDriverOptions, useGetDriverById, useUpdateDriver, useDeleteDriver };
