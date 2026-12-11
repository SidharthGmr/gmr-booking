import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  CreateMenuItemModel,
  CreateMenuModel,
  MenuFilterParams,
  MenuLocation,
  ReorderMenuItemsModel,
  UpdateMenuItemModel,
  UpdateMenuModel,
} from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const service = () => container.get<IUnitOfService>(TYPES.IUnitOfService).MenuService;

/** Every write invalidates the open menu as well as the list, because item edits change both. */
const useMenuInvalidation = () => {
  const queryClient = useQueryClient();
  return (menuId?: number | string) => {
    queryClient.invalidateQueries({ queryKey: ['MenuService.getAll'] });
    queryClient.invalidateQueries({ queryKey: ['MenuService.getPublic'] });
    if (menuId !== undefined) queryClient.invalidateQueries({ queryKey: ['MenuService.getById', Number(menuId)] });
    else queryClient.invalidateQueries({ queryKey: ['MenuService.getById'] });
  };
};

const useGetAllMenus = (params?: MenuFilterParams, enabled: boolean = true) =>
  useQuery({
    queryKey: ['MenuService.getAll', params],
    queryFn: () => service().getAll(params),
    enabled,
  });

const useGetMenuById = (id: number | string, enabled: boolean = true) =>
  useQuery({
    queryKey: ['MenuService.getById', Number(id)],
    queryFn: () => service().getById(id),
    enabled: enabled && !!id && Number(id) > 0,
  });

/** Public navigation; used by the header, which is a client component. */
const useGetPublicMenus = (location: MenuLocation | string, enabled: boolean = true) =>
  useQuery({
    queryKey: ['MenuService.getPublic', String(location).toLowerCase()],
    queryFn: () => service().getPublicByLocation(location),
    enabled,
    // Navigation changes rarely; this keeps every page view from refetching it.
    staleTime: 5 * 60 * 1000,
  });

const useCreateMenu = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: (model: CreateMenuModel) => service().create(model),
    onSettled: (response) => {
      if (response && response.status === 201) invalidate();
    },
    onError: (error) => error,
  });
};

const useUpdateMenu = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: ({ id, model }: { id: number | string; model: UpdateMenuModel }) => service().update(id, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidate(variables.id);
    },
    onError: (error) => error,
  });
};

const useDeleteMenu = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: (id: number | string) => service().delete(id),
    onSettled: (response) => {
      if (response && response.status === 200) invalidate();
    },
    onError: (error) => error,
  });
};

const useAddMenuItem = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: ({ menuId, model }: { menuId: number | string; model: CreateMenuItemModel }) => service().addItem(menuId, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 201) invalidate(variables.menuId);
    },
    onError: (error) => error,
  });
};

const useUpdateMenuItem = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    // menuId is carried through purely so the open menu can be invalidated afterwards.
    mutationFn: ({ itemId, model }: { itemId: number | string; menuId?: number | string; model: UpdateMenuItemModel }) =>
      service().updateItem(itemId, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidate(variables.menuId);
    },
    onError: (error) => error,
  });
};

const useDeleteMenuItem = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: ({ itemId }: { itemId: number | string; menuId?: number | string }) => service().deleteItem(itemId),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidate(variables.menuId);
    },
    onError: (error) => error,
  });
};

const useReorderMenuItems = () => {
  const invalidate = useMenuInvalidation();
  return useMutation({
    mutationFn: ({ menuId, model }: { menuId: number | string; model: ReorderMenuItemsModel }) => service().reorderItems(menuId, model),
    onSettled: (response, _error, variables) => {
      if (response && response.status === 200) invalidate(variables.menuId);
    },
    onError: (error) => error,
  });
};

export {
  useAddMenuItem,
  useCreateMenu,
  useDeleteMenu,
  useDeleteMenuItem,
  useGetAllMenus,
  useGetMenuById,
  useGetPublicMenus,
  useReorderMenuItems,
  useUpdateMenu,
  useUpdateMenuItem,
};
