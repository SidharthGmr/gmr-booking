import { AxiosResponse } from 'axios';
import {
  CreateMenuItemModel,
  CreateMenuModel,
  CustomResponse as Response,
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

export default interface IMenuService {
  create(model: CreateMenuModel): Promise<AxiosResponse<Response<MenuDto>>>;
  getAll(params?: MenuFilterParams): Promise<AxiosResponse<Response<ListResponseDto<MenuListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<MenuDto>>>;
  update(id: number | string, model: UpdateMenuModel): Promise<AxiosResponse<Response<MenuDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<MenuDto>>>;

  addItem(menuId: number | string, model: CreateMenuItemModel): Promise<AxiosResponse<Response<MenuItemDto>>>;
  updateItem(itemId: number | string, model: UpdateMenuItemModel): Promise<AxiosResponse<Response<MenuItemDto>>>;
  deleteItem(itemId: number | string): Promise<AxiosResponse<Response<MenuItemDto>>>;
  reorderItems(menuId: number | string, model: ReorderMenuItemsModel): Promise<AxiosResponse<Response<MenuDto>>>;

  /** Public navigation for one location - published menus and items only, no token needed. */
  getPublicByLocation(location: MenuLocation | string): Promise<AxiosResponse<Response<PublicMenuDto[]>>>;
}
