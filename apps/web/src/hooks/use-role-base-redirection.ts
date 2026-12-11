'use client';


import { useRouter } from 'next/navigation';
import { Roles } from '@cms/types';

/** Where a signed-in user belongs. Exported so links can point at it without a redirect. */
export function dashboardPathFor(roles: string[]): string {
  // Every role with a back-office seat lands on the same admin home; the screens inside it
  // are filtered per role by the sidebar and the API's own authorization.
  if (roles.includes(Roles.SUPER_ADMIN) || roles.includes(Roles.ADMIN) || roles.includes(Roles.EDITOR)) return '/admin';
  return '/access-denied';
}

export function useRoleRedirect() {
  const router = useRouter();

  function redirectToRoleBasedDashboard(roles: string[]) {
    router.replace(dashboardPathFor(roles));
  }

  return { redirectToRoleBasedDashboard };
}
