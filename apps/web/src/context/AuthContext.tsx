'use client';

import type { AuthResponseDto, IDriver, IUser } from '@taxi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { queryKeys } from '@/hooks/query-keys';
import { AUTH_EXPIRED_EVENT, tokenStorage } from '@/lib/token-storage';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';

const unitOfService = () => container.get<IUnitOfService>(TYPES.IUnitOfService);

export interface AuthContextValue {
  user: IUser | null;
  driver: IDriver | null;
  isAuthenticated: boolean;
  /** True while the initial `/auth/me` request for a stored token is in flight. */
  isBootstrapping: boolean;
  signIn: (auth: AuthResponseDto) => Promise<IUser>;
  signOut: (options?: { silent?: boolean }) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // localStorage is read after mount — the server and the first client render agree,
  // and the guards treat "not hydrated yet" as still bootstrapping.
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setToken(tokenStorage.get());
    setHydrated(true);
  }, []);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => unitOfService().AuthService.me(),
    enabled: !!token,
    staleTime: 5 * 60_000,
  });

  const signOut = useCallback(
    (options?: { silent?: boolean }) => {
      tokenStorage.clear();
      setToken(null);
      queryClient.clear();
      if (!options?.silent) toast.success('You have been signed out');
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (auth: AuthResponseDto) => {
      tokenStorage.set(auth.accessToken);
      setToken(auth.accessToken);
      const me = await queryClient.fetchQuery({
        queryKey: queryKeys.auth.me,
        queryFn: () => unitOfService().AuthService.me(),
      });
      return me.user;
    },
    [queryClient],
  );

  // The API client fires this when any request returns 401.
  useEffect(() => {
    const onExpired = () => {
      setToken(null);
      queryClient.clear();
      toast.error('Your session has expired. Please sign in again.');
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: token ? (meQuery.data?.user ?? null) : null,
      driver: token ? (meQuery.data?.driver ?? null) : null,
      isAuthenticated: !!token && !!meQuery.data,
      isBootstrapping: !hydrated || (!!token && meQuery.isPending),
      signIn,
      signOut,
    }),
    [token, hydrated, meQuery.data, meQuery.isPending, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
