'use client';

import type { UserRole } from '@taxi/shared';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { PageLoader } from '@/components/ui';
import { homePathFor, useAuth } from '@/hooks/useAuth';

/** Requires a signed-in user, optionally with one of the given roles. */
export function ProtectedRoute({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, isBootstrapping } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? '/';

  const wrongRole = !!user && !!roles && !roles.includes(user.role);

  useEffect(() => {
    if (isBootstrapping) return;
    if (!user) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    } else if (wrongRole) {
      router.replace(homePathFor(user.role));
    }
  }, [isBootstrapping, user, wrongRole, router, pathname]);

  if (isBootstrapping) return <PageLoader label="Signing you in…" />;
  if (!user || wrongRole) return <PageLoader label="Signing you in…" />;
  return <>{children}</>;
}

/** Sign-in / sign-up pages bounce authenticated users to their home. */
export function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const { user, isBootstrapping } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isBootstrapping && user) router.replace(homePathFor(user.role));
  }, [isBootstrapping, user, router]);

  if (isBootstrapping) return <PageLoader />;
  if (user) return <PageLoader />;
  return <>{children}</>;
}
