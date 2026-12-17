import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CategoryModel } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CategoryFilterParams } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useCreateCategory = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (model: CategoryModel) => unitOfService.CategoryService.create(model),
        onSettled: (response) => {
            if (response && response.status === 201) {
                queryClient.invalidateQueries({ queryKey: ['CategoryService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

const useGetAllCategories = (params?: CategoryFilterParams, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['CategoryService.getAll', params],
        queryFn: () => unitOfService.CategoryService.getAll(params),
        enabled,
    });
};

/** Public-site listing - Published, non-deleted categories only, no login needed. */
const useGetAllPublicCategories = (params?: CategoryFilterParams, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['CategoryService.getAllPublic', params],
        queryFn: () => unitOfService.CategoryService.getAllPublic(params),
        enabled,
    });
};

const useGetCategoryById = (id: number | string, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['CategoryService.getById', id],
        queryFn: () => unitOfService.CategoryService.getById(id),
        enabled: enabled && !!id,
    });
};

type UpdateCategoryArgs = { id: number | string; model: Partial<CategoryModel> };

const useUpdateCategory = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, model }: UpdateCategoryArgs) => unitOfService.CategoryService.update(id, model),
        onSettled: (response) => {
            if (response && response.status === 200) {
                queryClient.invalidateQueries({ queryKey: ['CategoryService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

const useDeleteCategory = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number | string) => unitOfService.CategoryService.delete(id),
        onSettled: (response) => {
            // The API answers 200 with a `status: 204` field in the body - keying off 204 here
            // meant the list was never invalidated after a delete.
            if (response && response.status === 200) {
                queryClient.invalidateQueries({ queryKey: ['CategoryService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

export {
    useCreateCategory,
    useGetAllCategories,
    useGetAllPublicCategories,
    useGetCategoryById,
    useUpdateCategory,
    useDeleteCategory,
};
