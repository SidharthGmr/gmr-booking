import { ListResponseDto, MenuDto, MenuFilterParams, MenuItemDto, MenuListItemDto, MenuLocation, PublicMenuDto } from '@cms/types';
import { Prisma } from '@prisma/client';

export interface IMenuRepository {
  findAll(filters?: MenuFilterParams): Promise<ListResponseDto<MenuListItemDto>>;
  /** The menu plus its whole item tree; null when the id does not exist. */
  findById(id: number): Promise<MenuDto | null>;
  findBySlug(slug: string): Promise<MenuDto | null>;
  /** Published menu + published items only - what the public header/footer render. */
  findPublicByLocation(location: MenuLocation): Promise<PublicMenuDto[]>;
  slugExists(slug: string, exceptId?: number): Promise<boolean>;

  create(data: Prisma.MenuUncheckedCreateInput): Promise<MenuDto>;
  update(id: number, data: Prisma.MenuUncheckedUpdateInput): Promise<MenuDto>;
  delete(id: number): Promise<MenuDto>;

  findItemById(itemId: number): Promise<MenuItemDto | null>;
  createItem(data: Prisma.MenuItemUncheckedCreateInput): Promise<MenuItemDto>;
  updateItem(itemId: number, data: Prisma.MenuItemUncheckedUpdateInput): Promise<MenuItemDto>;
  deleteItem(itemId: number): Promise<MenuItemDto>;
  /** Highest displayOrder currently used under a parent, so a new item lands at the end. */
  maxItemOrder(menuId: number, parentId: number | null): Promise<number>;
}
