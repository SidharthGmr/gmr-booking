'use client';


import { useRouter } from 'next/navigation';
import { isCustomerRole, isDriverRole, Roles } from '@cms/types';

/** Where a signed-in user belongs. Exported so links can point at it without a redirect. */
export function dashboardPathFor(roles: string[]): string {
  // The super admin's control room; the full admin area stays one sidebar click away.
  if (roles.includes(Roles.SUPER_ADMIN)) return '/super-admin';
  // Every other role with a back-office seat lands on the admin home; the screens inside
  // it are filtered per role by the sidebar and the API's own authorization.
  if (roles.includes(Roles.ADMIN) || roles.includes(Roles.EDITOR)) return '/admin';
  // The fleet owner's portal, not /admin: the admin home opens with business-wide reports
  // this role may not read, and a landing page that greets you with a 403 is a locked door.
  if (roles.includes(Roles.FLEET_OWNER)) return '/fleet';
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
