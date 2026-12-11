import {
  Bell,
  CalendarCheck,
  Car,
  FileText,
  FolderTree,
  ContactRound,
  Images,
  Inbox,
  LayoutDashboard,
  ListTree,
  MailPlus,
  Newspaper,
  Tags,
  UserCircle,
  UserCog,
  Users,
} from 'lucide-react';
import { Roles } from '@cms/types';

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
    id: 'pages',
    title: 'Pages',
    icon: FileText,
    url: '/admin/pages/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'posts',
    title: 'Posts',
    icon: Newspaper,
    url: '/admin/posts/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  },
  {
    id: 'categories',
    title: 'Categories',
    icon: FolderTree,
    url: '/admin/categories/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  },
  {
    id: 'menus',
    title: 'Menus',
    icon: ListTree,
    url: '/admin/menus/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
  {
    id: 'media',
    title: 'Media',
    icon: Images,
    url: '/admin/media/',
    group: 'Content',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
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
  {
    id: 'subscribers',
    title: 'Subscribers',
    icon: MailPlus,
    url: '/admin/subscribers/',
    group: 'Audience',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
  },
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
    id: 'all-users',
    title: 'All Users',
    icon: UserCog,
    url: '/admin/users/',
    group: 'Administration',
    isActive: false,
    role: [Roles.SUPER_ADMIN],
  },
  {
    id: 'profile',
    title: 'My Profile',
    icon: UserCircle,
    url: '/admin/profile/',
    group: 'Administration',
    isActive: false,
    role: [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR],
  },
];
