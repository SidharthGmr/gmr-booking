import {
  CreateVehicleTypeModel,
  CustomResponse,
  ListResponseDto,
  PublicRateCardDto,
  Status,
  UpdateVehicleTypeModel,
  VehicleTypeDto,
  VehicleTypeFilterParams,
  VehicleTypeListItemDto,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseIntQuery } from '../utils/query.util';

export class VehicleTypeController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  /** Public: the published rate card, no token required. */
  getPublicRateCard = async (_req: Request, res: Response): Promise<Response<CustomResponse<PublicRateCardDto[]>>> => {
    const data = await this.unitOfService.VehicleType.getPublicRateCard();
    return res.status(200).json({ success: true, message: 'Rate card fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleTypeDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.VehicleType.create(req.body as CreateVehicleTypeModel, userId);
    return res.status(201).json({ success: true, message: 'Cab class created successfully', data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<VehicleTypeListItemDto>>>> => {
    const filters: VehicleTypeFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as Status | undefined,
        search: req.query['search'] as string | undefined,
        includeDeleted: parseBoolQuery(req.query['includeDeleted']),
        startDate: req.query['startDate'] ? new Date(req.query['startDate'] as string) : undefined,
        endDate: req.query['endDate'] ? new Date(req.query['endDate'] as string) : undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.VehicleType.getAll(filters);
    return res.status(200).json({ success: true, message: 'Cab classes fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleTypeDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.VehicleType.getById(id);
    return res.status(200).json({ success: true, message: 'Cab class fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleTypeDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.VehicleType.update(id, req.body as UpdateVehicleTypeModel, userId);
    return res.status(200).json({ success: true, message: 'Cab class updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleTypeDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.VehicleType.delete(id, userId);
    return res.status(200).json({ success: true, message: 'Cab class deleted successfully', data });
  };
}
