export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER' | 'CUSTOMER' | 'DRIVER';

export enum Roles {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  EDITOR = 'EDITOR',
  USER = 'USER',
  CUSTOMER = 'CUSTOMER',
  DRIVER = 'DRIVER',
  Administrator = 'Administrator',
}

/**
 * Who runs the business. Every booking, fleet, fare, payment and report write is gated to
 * these two.
 */
export const ADMIN_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN'];

/**
 * Who may ride.
 *
 * `USER` is here because it is what every account created before the taxi roles existed
 * carries; it means the same thing as `CUSTOMER` and is accepted everywhere a customer is.
 * New self-registrations are always `CUSTOMER`.
 */
export const CUSTOMER_ROLES: Role[] = ['CUSTOMER', 'USER'];

/** Who may drive. */
export const DRIVER_ROLES: Role[] = ['DRIVER'];

/** Anyone with a back-office seat, content roles included. */
export const BACK_OFFICE_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'EDITOR'];

export const isAdminRole = (role: string | null | undefined): boolean => ADMIN_ROLES.includes(role as Role);

export const isCustomerRole = (role: string | null | undefined): boolean => CUSTOMER_ROLES.includes(role as Role);

export const isDriverRole = (role: string | null | undefined): boolean => DRIVER_ROLES.includes(role as Role);

/** Where a signed-in user lands, and the home their shell links back to. */
export const homeUrlForRole = (role: string | null | undefined): string => {
  if (isDriverRole(role)) return '/driver';
  if (isCustomerRole(role)) return '/customer';
  return '/admin';
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  EDITOR: 'Editor',
  USER: 'Customer',
  CUSTOMER: 'Customer',
  DRIVER: 'Driver',
};
