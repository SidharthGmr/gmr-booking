import {
  BadgeIndianRupee,
  Banknote,
  Bell,
  CalendarCheck,
  CalendarRange,
  Car,
  CarTaxiFront,
  ContactRound,
  FileText,
  FolderTree,
  Gauge,
  History,
  Images,
  Inbox,
  LayoutDashboard,
  ListChecks,
  ListTree,
  MapPinned,
  Newspaper,
  ReceiptText,
  SquareUser,
  Star,
  Tags,
  TicketPercent,
  Undo2,
  UserCog,
  Users,
} from 'lucide-react';
import { Roles } from '@cms/types';
import type { LucideIcon } from 'lucide-react';

export interface SideBarMenuDto {
  id: string;
  title: string;
  icon: any; // React component
  url: string;
  class?: string;
  /** Section heading the item is listed under; items without one go into a trailing unlabelled section. */
  group?: string;
  submenu?: SideBarSubMenuDto[];
  isActive?: boolean;
  role: string[];
}
export interface SideBarSubMenuDto {
  id: string;
  title: string;
  icon: any;
  url: string;
  class?: string;
  subsubmenu?: SideBarSubSubMenuDto[];
  role: string[];
  isActive?: boolean;
}

export interface SideBarSubSubMenuDto {
  id: string;
  title: string;
  icon: any;
  url: string;
  class?: string;
  role: string[];
  isActive?: boolean;
}

/**
 * The rider and driver portal navigation, kept here with the admin menu so every menu in
 * the product is declared in this one file. The portals are single-role surfaces - the
 * route itself is the permission (see src/middleware.ts) - so entries carry no role array.
 */
export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only highlight on an exact match - otherwise the index item is lit on every child page. */
  exact?: boolean;
}

export const CustomerNavMenu: PortalNavItem[] = [
  { href: '/customer', label: 'Book a ride', icon: MapPinned, exact: true },
  { href: '/customer/rides', label: 'My rides', icon: History },
  { href: '/customer/payments', label: 'Payments', icon: ReceiptText },
];

export const DriverNavMenu: PortalNavItem[] = [
  { href: '/driver', label: 'Dashboard', icon: Gauge, exact: true },
  { href: '/driver/rides', label: 'Ride history', icon: History },
  { href: '/driver/earnings', label: 'Earnings', icon: BadgeIndianRupee },
  { href: '/driver/vehicles', label: 'My vehicles', icon: Car },
  { href: '/driver/reviews', label: 'Ratings', icon: Star },
];

export const SideBarMenu: SideBarMenuDto[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    url: '/admin',
    group: 'Overview',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  },
  // Dispatch comes before the CMS sections: this is a taxi desk that happens to own a
  // website, not the other way round. Editors never see any of it - booking is admin-only.
  {
    id: 'bookings',
    title: 'Bookings',
    icon: CalendarCheck,
    url: '/admin/bookings/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'drivers',
    title: 'Drivers',
    icon: ContactRound,
    url: '/admin/drivers/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'vehicles',
    title: 'Cabs',
    icon: Car,
    url: '/admin/vehicles/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'vehicle-types',
    title: 'Cab Classes',
    icon: Tags,
    url: '/admin/vehicle-types/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'fare-rules',
    title: 'Fare Rules',
    icon: TicketPercent,
    url: '/admin/fare-rules/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'payments',
    title: 'Payments',
    icon: Banknote,
    url: '/admin/payments/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'reviews',
    title: 'Ratings',
    icon: Star,
    url: '/admin/reviews/',
    group: 'Operations',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  /*
   * The company's own cars, kept in their own group rather than under Operations.
   * These are rented over the counter and never quoted to the public, so mixing them in
   * with Bookings and Cabs - which are the marketplace's partner vehicles - invites the
   * office to edit the wrong thing.
   */
  {
    id: 'fleet-bookings',
    title: 'Fleet Bookings',
    icon: CalendarRange,
    url: '/admin/fleet/bookings/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'fleet-all-bookings',
    title: 'All Bookings',
    icon: ListChecks,
    url: '/admin/fleet/bookings/all/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'fleet-cars',
    title: 'Fleet Cars',
    icon: CarTaxiFront,
    url: '/admin/fleet/cars/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'fleet-drivers',
    title: 'Fleet Drivers',
    icon: SquareUser,
    url: '/admin/fleet/drivers/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  /*
   * The same four screens again at the fleet owner's own address: the office reaches
   * them under /admin/fleet above, a fleet owner's whole world lives under /fleet,
   * and the group reads the same from either seat.
   */
  {
    // The shared empty-cab board: the one screen every role gets. A returning empty
    // cab is public knowledge inside the company - whoever spots it can act on it.
    id: 'empty-cabs',
    title: 'Empty Cabs',
    icon: Undo2,
    url: '/empty-cabs/',
    group: 'Overview',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR, Roles.USER, Roles.CUSTOMER, Roles.DRIVER, Roles.FLEET_OWNER],
  },
  {
    id: 'my-fleet-bookings',
    title: 'Fleet Bookings',
    icon: CalendarRange,
    url: '/fleet/bookings/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.FLEET_OWNER],
  },
  {
    id: 'my-fleet-all-bookings',
    title: 'All Bookings',
    icon: ListChecks,
    url: '/fleet/bookings/all/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.FLEET_OWNER],
  },
  {
    id: 'my-fleet-cars',
    title: 'Fleet Cars',
    icon: CarTaxiFront,
    url: '/fleet/cars/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.FLEET_OWNER],
  },
  {
    id: 'my-fleet-drivers',
    title: 'Fleet Drivers',
    icon: SquareUser,
    url: '/fleet/drivers/',
    group: 'Own Fleet',
    isActive: false,
    role: [Roles.FLEET_OWNER],
  },
  {
    id: 'pages',
    title: 'Pages',
    icon: FileText,
    url: '/admin/pages/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'posts',
    title: 'Posts',
    icon: Newspaper,
    url: '/admin/posts/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'categories',
    title: 'Categories',
    icon: FolderTree,
    url: '/admin/categories/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'menus',
    title: 'Menus',
    icon: ListTree,
    url: '/admin/menus/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'media',
    title: 'Media',
    icon: Images,
    url: '/admin/media/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'contact-messages',
    title: 'Contact Messages',
    icon: Inbox,
    url: '/admin/contact-messages/',
    group: 'Audience',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  // {
  //   id: 'subscribers',
  //   title: 'Subscribers',
  //   icon: MailPlus,
  //   url: '/admin/subscribers/',
  //   group: 'Audience',
  //   isActive: false,
  //   role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  // },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    url: '/admin/notifications/',
    group: 'Audience',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  },
  {
    id: 'users',
    title: 'Users',
    icon: Users,
    url: '/admin/users/',
    group: 'Administration',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    // The super admin's own room: every account, with role, password and activation
    // in reach. Also where a super admin lands after signing in.
    id: 'super-admin',
    title: 'User Control',
    icon: UserCog,
    url: '/super-admin/',
    group: 'Administration',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  // {
  //   id: 'all-users',
  //   title: 'All Users',
  //   icon: UserCog,
  //   url: '/admin/users/',
  //   group: 'Administration',
  //   isActive: false,
  //   role: [Roles.SUPER_ADMIN],
  // },
  // {
  //   id: 'profile',
  //   title: 'My Profile',
  //   icon: UserCircle,
  //   url: '/admin/profile/',
  //   group: 'Administration',
  //   isActive: false,
  //   role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  // },
  /*
   * The portals, for the same AppSidebar shell. A driver signs into the admin chrome and
   * sees only these; the middleware keeps everyone else out of the routes themselves.
   * Customer entries are here for the same treatment the moment the customer layout
   * adopts the shell - PortalShell renders CustomerNavMenu until then.
   */
  {
    id: 'driver-dashboard',
    title: 'Dashboard',
    icon: Gauge,
    url: '/driver/',
    group: 'Driver',
    role: [Roles.DRIVER],
  },
  {
    id: 'driver-rides',
    title: 'Ride history',
    icon: History,
    url: '/driver/rides/',
    group: 'Driver',
    role: [Roles.DRIVER],
  },
  {
    id: 'driver-earnings',
    title: 'Earnings',
    icon: BadgeIndianRupee,
    url: '/driver/earnings/',
    group: 'Driver',
    role: [Roles.DRIVER],
  },
  {
    id: 'driver-vehicles',
    title: 'My vehicles',
    icon: Car,
    url: '/driver/vehicles/',
    group: 'Driver',
    role: [Roles.DRIVER],
  },
  {
    id: 'driver-reviews',
    title: 'Ratings',
    icon: Star,
    url: '/driver/reviews/',
    group: 'Driver',
    role: [Roles.DRIVER],
  },
  {
    id: 'customer-book',
    title: 'Book a ride',
    icon: MapPinned,
    url: '/customer/',
    group: 'Customer',
    role: [Roles.CUSTOMER, Roles.USER],
  },
  {
    id: 'customer-rides',
    title: 'My rides',
    icon: History,
    url: '/customer/rides/',
    group: 'Customer',
    role: [Roles.CUSTOMER, Roles.USER],
  },
  {
    id: 'customer-payments',
    title: 'Payments',
    icon: ReceiptText,
    url: '/customer/payments/',
    group: 'Customer',
    role: [Roles.CUSTOMER, Roles.USER],
  },
];
