export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER' | 'CUSTOMER' | 'DRIVER' | 'FLEET_OWNER';

export enum Roles {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  EDITOR = 'EDITOR',
  USER = 'USER',
  CUSTOMER = 'CUSTOMER',
  DRIVER = 'DRIVER',
  FLEET_OWNER = 'FLEET_OWNER',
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

/**
 * Who runs the rental fleet - a travel-agency owner whose seat is the Own Fleet module
 * and nothing else of the back office. Single-site install, single fleet: this role sees
 * *the* fleet, not a per-agency slice of it; carving the data per owner would mean the
 * tenancy rework the schema deliberately avoids.
 */
export const FLEET_OWNER_ROLES: Role[] = ['FLEET_OWNER'];

/** Anyone with a back-office seat, content and fleet roles included. */
export const BACK_OFFICE_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'FLEET_OWNER'];

export const isAdminRole = (role: string | null | undefined): boolean => ADMIN_ROLES.includes(role as Role);

export const isCustomerRole = (role: string | null | undefined): boolean => CUSTOMER_ROLES.includes(role as Role);

export const isDriverRole = (role: string | null | undefined): boolean => DRIVER_ROLES.includes(role as Role);

export const isFleetOwnerRole = (role: string | null | undefined): boolean => FLEET_OWNER_ROLES.includes(role as Role);

/** Where a signed-in user lands, and the home their shell links back to. */
export const homeUrlForRole = (role: string | null | undefined): string => {
  if (isDriverRole(role)) return '/driver';
  if (isCustomerRole(role)) return '/customer';
  // The fleet owner's own portal, not the admin shell: /admin opens with business-wide
  // reports this role is not allowed to read, and a landing page that starts with a
  // 403 is a wall.
  if (isFleetOwnerRole(role)) return '/fleet';
  // The super admin's control room; the full admin area stays one sidebar click away.
  if (role === 'SUPER_ADMIN') return '/super-admin';
  return '/admin';
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  EDITOR: 'Editor',
  USER: 'Customer',
  CUSTOMER: 'Customer',
  DRIVER: 'Driver',
  FLEET_OWNER: 'Fleet owner',
};
