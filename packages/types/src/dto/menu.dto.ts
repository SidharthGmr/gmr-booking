import { MenuItemTarget, MenuLocation } from '../enum/menu-location.enum';
import { Status } from '../enum/status.enum';

/** One link in a menu, with its submenu already nested under `children`. */
export interface MenuItemDto {
  id: number;
  menuId: number;
  parentId: number | null;
  label: string;
  /** Free-text link; null when the item points at a CMS page instead. */
  url: string | null;
  cmsPageId: number | null;
  /** Slug of the linked CMS page, resolved at read time so a rename cannot break the menu. */
  cmsPageSlug: string | null;
  /** What the renderer should actually navigate to: `/<cmsPageSlug>` when set, else `url`. */
  href: string;
  target: MenuItemTarget;
  icon: string | null;
  displayOrder: number;
  status: Status;
  createdAt: Date | string;
  updatedAt: Date | string | null;
  children: MenuItemDto[];
}

/** A menu plus its full item tree - what the admin editor loads. */
export interface MenuDto {
  id: number;
  name: string;
  slug: string;
  location: MenuLocation;
  description: string | null;
  status: Status;
  displayOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
  items: MenuItemDto[];
}

/** The row the admin list renders; the item tree is left out. */
export interface MenuListItemDto {
  id: number;
  name: string;
  slug: string;
  location: MenuLocation;
  description: string | null;
  status: Status;
  displayOrder: number;
  /** Total items in the menu, including submenu entries. */
  itemCount: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** Trimmed to what a public renderer needs; nothing an anonymous visitor should not see. */
export interface PublicMenuItemDto {
  label: string;
  href: string;
  target: MenuItemTarget;
  icon: string | null;
  children: PublicMenuItemDto[];
}

export interface PublicMenuDto {
  name: string;
  slug: string;
  location: MenuLocation;
  items: PublicMenuItemDto[];
}
