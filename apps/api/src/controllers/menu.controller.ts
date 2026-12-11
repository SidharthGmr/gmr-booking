import {
  CreateMenuItemModel,
  CreateMenuModel,
  CustomResponse,
  ListResponseDto,
  MenuDto,
  MenuFilterParams,
  MenuItemDto,
  MenuListItemDto,
  MenuLocation,
  MenuLocationEnum,
  PublicMenuDto,
  ReorderMenuItemsModel,
  Status,
  UpdateMenuItemModel,
  UpdateMenuModel,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import IUnitOfService from '../services/interfaces/iunitof.service';

function parseIntQuery(value: unknown): number | undefined {
  if (value === undefined || value === '') return undefined;
  const parsed = parseInt(value as string, 10);
  return isNaN(parsed) ? undefined : parsed;
}

/** `header`/`footer` in any casing; anything else is treated as not supplied. */
function parseLocation(value: unknown): MenuLocation | undefined {
  const raw = String(value ?? '').toUpperCase();
  return raw === MenuLocationEnum.Header || raw === MenuLocationEnum.Footer ? (raw as MenuLocation) : undefined;
}

export class MenuController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuDto>>> => {
    const data = await this.unitOfService.Menu.create(req.body as CreateMenuModel, req.user?.userId);
    return res.status(201).json({ success: true, message: 'Menu created successfully', data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<MenuListItemDto>>>> => {
    const filters: MenuFilterParams = Object.fromEntries(
      Object.entries({
        location: parseLocation(req.query['location']),
        status: req.query['status'] as Status | undefined,
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: req.query['showAllRecords'] !== undefined ? req.query['showAllRecords'] === 'true' : undefined,
        startDate: req.query['startDate'] ? new Date(req.query['startDate'] as string) : undefined,
        endDate: req.query['endDate'] ? new Date(req.query['endDate'] as string) : undefined,
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Menu.getAll(filters);
    return res.status(200).json({ success: true, message: 'Menus fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Menu.getById(id);
    return res.status(200).json({ success: true, message: 'Menu fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Menu.update(id, req.body as UpdateMenuModel, req.user?.userId);
    return res.status(200).json({ success: true, message: 'Menu updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Menu.delete(id);
    return res.status(200).json({ success: true, message: 'Menu deleted successfully', data });
  };

  addItem = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuItemDto>>> => {
    const menuId = parseInt(req.params['id'] as string, 10);
    if (isNaN(menuId)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Menu.addItem(menuId, req.body as CreateMenuItemModel);
    return res.status(201).json({ success: true, message: 'Menu item added successfully', data });
  };

  updateItem = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuItemDto>>> => {
    const itemId = parseInt(req.params['itemId'] as string, 10);
    if (isNaN(itemId)) return res.status(400).json({ success: false, message: 'Invalid item id' });

    const data = await this.unitOfService.Menu.updateItem(itemId, req.body as UpdateMenuItemModel);
    return res.status(200).json({ success: true, message: 'Menu item updated successfully', data });
  };

  deleteItem = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuItemDto>>> => {
    const itemId = parseInt(req.params['itemId'] as string, 10);
    if (isNaN(itemId)) return res.status(400).json({ success: false, message: 'Invalid item id' });

    const data = await this.unitOfService.Menu.deleteItem(itemId);
    return res.status(200).json({ success: true, message: 'Menu item deleted successfully', data });
  };

  reorderItems = async (req: Request, res: Response): Promise<Response<CustomResponse<MenuDto>>> => {
    const menuId = parseInt(req.params['id'] as string, 10);
    if (isNaN(menuId)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Menu.reorderItems(menuId, req.body as ReorderMenuItemsModel);
    return res.status(200).json({ success: true, message: 'Menu reordered successfully', data });
  };

  // Public navigation: no token. Only Published menus and Published items come back.
  getPublicByLocation = async (req: Request, res: Response): Promise<Response<CustomResponse<PublicMenuDto[]>>> => {
    const location = parseLocation(req.params['location']);
    if (!location) return res.status(400).json({ success: false, message: 'Location must be header or footer' });

    const data = await this.unitOfService.Menu.getPublicByLocation(location);
    return res.status(200).json({ success: true, message: 'Menus fetched successfully', data });
  };
}
