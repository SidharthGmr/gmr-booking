import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CreatePostModel, PostFilterParams, UpdatePostModel } from '@cms/types';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useCreatePost = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (model: CreatePostModel) => unitOfService.PostService.create(model),
        onSettled: (response) => {
            if (response && response.status === 201) {
                queryClient.invalidateQueries({ queryKey: ['PostService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

const useGetAllPosts = (params?: PostFilterParams, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['PostService.getAll', params],
        queryFn: () => unitOfService.PostService.getAll(params),
        enabled,
    });
};

/** Public blog index - Published, non-deleted posts only, no login needed. */
const useGetAllPublicPosts = (params?: PostFilterParams, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['PostService.getAllPublic', params],
        queryFn: () => unitOfService.PostService.getAllPublic(params),
        enabled,
    });
};

const useGetPostById = (id: number | string, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['PostService.getById', id],
        queryFn: () => unitOfService.PostService.getById(id),
        enabled: enabled && !!id,
    });
};

const useGetPublicPostBySlug = (slug: string, enabled: boolean = true) => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

    return useQuery({
        queryKey: ['PostService.getPublicBySlug', slug],
        queryFn: () => unitOfService.PostService.getPublicBySlug(slug),
        enabled: enabled && !!slug,
    });
};

type UpdatePostArgs = { id: number | string; model: UpdatePostModel };

const useUpdatePost = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, model }: UpdatePostArgs) => unitOfService.PostService.update(id, model),
        onSettled: (response) => {
            if (response && response.status === 200) {
                queryClient.invalidateQueries({ queryKey: ['PostService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

const useDeletePost = () => {
    const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number | string) => unitOfService.PostService.delete(id),
        onSettled: (response) => {
            if (response && response.status === 200) {
                queryClient.invalidateQueries({ queryKey: ['PostService.getAll'] });
            }
        },
        onError: (error) => error,
    });
};

export {
    useCreatePost,
    useGetAllPosts,
    useGetAllPublicPosts,
    useGetPostById,
    useGetPublicPostBySlug,
    useUpdatePost,
    useDeletePost,
};
