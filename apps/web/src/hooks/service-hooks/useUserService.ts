import type { UpdateProfileDto, UserListParams, UserStatus } from '@taxi/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import { queryKeys } from '../query-keys';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateProfileDto) => unitOfService().UserService.updateProfile(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.auth.me });
      toast.success('Profile updated');
    },
  });
}

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => unitOfService().UserService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      unitOfService().UserService.updateStatus(id, { status }),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: queryKeys.users.all });
      qc.invalidateQueries({ queryKey: queryKeys.drivers.all });
      toast.success(user.status === 'BLOCKED' ? `${user.name} suspended` : `${user.name} reactivated`);
    },
  });
}
