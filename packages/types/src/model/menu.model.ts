import { MenuItemTarget, MenuLocation } from '../enum/menu-location.enum';
import { Status } from '../enum/status.enum';

export interface CreateMenuModel {
  name: string;
  /** Generated from the name when omitted; always normalised server-side. */
  slug?: string | null;
  location?: MenuLocation;
  description?: string | null;
  status?: Status;
  displayOrder?: number;
}

export type UpdateMenuModel = Partial<CreateMenuModel>;

export interface CreateMenuItemModel {
  label: string;
  /** Required unless `cmsPageId` is given. */
  url?: string | null;
  /** Links to a CMS page by id, so the menu survives a slug rename. */
  cmsPageId?: number | null;
  /** Omit for a top-level entry; set to nest this item as a submenu link. */
  parentId?: number | null;
  target?: MenuItemTarget;
  icon?: string | null;
  displayOrder?: number;
  status?: Status;
}

export type UpdateMenuItemModel = Partial<CreateMenuItemModel>;

/** One row of a drag-and-drop reorder: the new parent and position for an existing item. */
export interface ReorderMenuItemModel {
  id: number;
  parentId?: number | null;
  displayOrder: number;
}

export interface ReorderMenuItemsModel {
  items: ReorderMenuItemModel[];
}
