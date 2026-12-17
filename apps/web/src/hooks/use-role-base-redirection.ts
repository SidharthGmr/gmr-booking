'use client';


import { useRouter } from 'next/navigation';
import { isCustomerRole, isDriverRole, Roles } from '@cms/types';

/** Where a signed-in user belongs. Exported so links can point at it without a redirect. */
export function dashboardPathFor(roles: string[]): string {
  // Every role with a back-office seat lands on the same admin home; the screens inside it
  // are filtered per role by the sidebar and the API's own authorization.
  if (roles.includes(Roles.SUPER_ADMIN) || roles.includes(Roles.ADMIN) || roles.includes(Roles.EDITOR)) return '/admin';
  // Drivers before customers: the check is on the role, and a driver account is never also
  // a customer one. Without these two lines a rider signing in lands on /access-denied,
  // which is how it behaved before the portals existed.
  if (roles.some(isDriverRole)) return '/driver';
  if (roles.some(isCustomerRole)) return '/customer';
  return '/access-denied';
}

export function useRoleRedirect() {
  const router = useRouter();

  function redirectToRoleBasedDashboard(roles: string[]) {
    router.replace(dashboardPathFor(roles));
  }

  return { redirectToRoleBasedDashboard };
}
