import {
  CreateMenuItemModel,
  CreateMenuModel,
  ListResponseDto,
  MenuDto,
  MenuFilterParams,
  MenuItemDto,
  MenuListItemDto,
  MenuLocation,
  PublicMenuDto,
  ReorderMenuItemsModel,
  UpdateMenuItemModel,
  UpdateMenuModel,
} from '@cms/types';

export interface IMenuService {
  create(model: CreateMenuModel, actorUserId?: string): Promise<MenuDto>;
  getAll(filters?: MenuFilterParams): Promise<ListResponseDto<MenuListItemDto>>;
  getById(id: number): Promise<MenuDto>;
  update(id: number, model: UpdateMenuModel, actorUserId?: string): Promise<MenuDto>;
  delete(id: number): Promise<MenuDto>;

  addItem(menuId: number, model: CreateMenuItemModel): Promise<MenuItemDto>;
  updateItem(itemId: number, model: UpdateMenuItemModel): Promise<MenuItemDto>;
  deleteItem(itemId: number): Promise<MenuItemDto>;
  /** Applies a whole drag-and-drop result in one transaction. */
  reorderItems(menuId: number, model: ReorderMenuItemsModel): Promise<MenuDto>;

  /** Published menus and items for one location - what the header/footer render. */
  getPublicByLocation(location: MenuLocation): Promise<PublicMenuDto[]>;
}
