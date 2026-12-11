import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IMenuService from './interfaces/IMenuService';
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

@injectable()
export default class MenuService implements IMenuService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreateMenuModel): Promise<AxiosResponse<Response<MenuDto>>> {
    return this.httpService.call().post<MenuDto, AxiosResponse<Response<MenuDto>>>('/menus', model);
  }

  getAll(params?: MenuFilterParams): Promise<AxiosResponse<Response<ListResponseDto<MenuListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<MenuListItemDto>, AxiosResponse<Response<ListResponseDto<MenuListItemDto>>>>('/menus', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<MenuDto>>> {
    return this.httpService.call().get<MenuDto, AxiosResponse<Response<MenuDto>>>(`/menus/${id}`);
  }

  update(id: number | string, model: UpdateMenuModel): Promise<AxiosResponse<Response<MenuDto>>> {
    return this.httpService.call().put<MenuDto, AxiosResponse<Response<MenuDto>>>(`/menus/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<MenuDto>>> {
    return this.httpService.call().delete<MenuDto, AxiosResponse<Response<MenuDto>>>(`/menus/${id}`);
  }

  addItem(menuId: number | string, model: CreateMenuItemModel): Promise<AxiosResponse<Response<MenuItemDto>>> {
    return this.httpService.call().post<MenuItemDto, AxiosResponse<Response<MenuItemDto>>>(`/menus/${menuId}/items`, model);
  }

  updateItem(itemId: number | string, model: UpdateMenuItemModel): Promise<AxiosResponse<Response<MenuItemDto>>> {
    return this.httpService.call().put<MenuItemDto, AxiosResponse<Response<MenuItemDto>>>(`/menus/items/${itemId}`, model);
  }

  deleteItem(itemId: number | string): Promise<AxiosResponse<Response<MenuItemDto>>> {
    return this.httpService.call().delete<MenuItemDto, AxiosResponse<Response<MenuItemDto>>>(`/menus/items/${itemId}`);
  }

  reorderItems(menuId: number | string, model: ReorderMenuItemsModel): Promise<AxiosResponse<Response<MenuDto>>> {
    return this.httpService.call().put<MenuDto, AxiosResponse<Response<MenuDto>>>(`/menus/${menuId}/items/reorder`, model);
  }

  getPublicByLocation(location: MenuLocation | string): Promise<AxiosResponse<Response<PublicMenuDto[]>>> {
    return this.httpService
      .call()
      .get<PublicMenuDto[], AxiosResponse<Response<PublicMenuDto[]>>>(`/menus/public/${String(location).toLowerCase()}`);
  }
}
