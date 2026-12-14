import type { ChangePasswordDto, LoginDto, RegisterDto, UserRole } from '@taxi/shared';
import { useMutation } from '@tanstack/react-query';
import { useContext } from 'react';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { AuthContext } from '@/context/AuthContext';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Landing route for each role after sign-in. */
export const homePathFor = (role: UserRole | undefined) =>
  role === 'ADMIN' ? '/admin' : role === 'AGENT' ? '/agent' : role === 'DRIVER' ? '/driver' : '/customer';

export function useLogin() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (dto: LoginDto) => unitOfService().AuthService.login(dto),
    onSuccess: async (auth) => {
      const user = await signIn(auth);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    },
    meta: { silentError: true },
  });
}

export function useRegister() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (dto: RegisterDto) => unitOfService().AuthService.register(dto),
    onSuccess: async (auth) => {
      const user = await signIn(auth);
      toast.success(`Welcome to Gaddiwala, ${user.name.split(' ')[0]}!`);
    },
    meta: { silentError: true },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (dto: ChangePasswordDto) => unitOfService().AuthService.changePassword(dto),
    onSuccess: () => toast.success('Password updated'),
  });
}
