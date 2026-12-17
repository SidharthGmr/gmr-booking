import {
  CreateVehicleModel,
  CustomResponse,
  FuelType,
  ListResponseDto,
  UpdateVehicleModel,
  VehicleDto,
  VehicleFilterParams,
  VehicleListItemDto,
  VehicleOptionDto,
  VehicleStatus,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseDateQuery, parseIntQuery } from '../utils/query.util';

export class VehicleController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.create(req.body as CreateVehicleModel, userId);
    return res.status(201).json({ success: true, message: 'Cab added successfully', data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<VehicleListItemDto>>>> => {
    const filters: VehicleFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as VehicleStatus | undefined,
        vehicleTypeId: parseIntQuery(req.query['vehicleTypeId']),
        driverId: parseIntQuery(req.query['driverId']),
        fuelType: req.query['fuelType'] as FuelType | undefined,
        documentsExpiringSoon: parseBoolQuery(req.query['documentsExpiringSoon']),
        search: req.query['search'] as string | undefined,
        includeDeleted: parseBoolQuery(req.query['includeDeleted']),
        startDate: parseDateQuery(req.query['startDate']),
        endDate: parseDateQuery(req.query['endDate']),
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Vehicle.getAll(filters);
    return res.status(200).json({ success: true, message: 'Cabs fetched successfully', data });
  };

  getOptions = async (_req: Request, res: Response): Promise<Response<CustomResponse<VehicleOptionDto[]>>> => {
    const data = await this.unitOfService.Vehicle.getOptions();
    return res.status(200).json({ success: true, message: 'Cabs fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Vehicle.getById(id);
    return res.status(200).json({ success: true, message: 'Cab fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.update(id, req.body as UpdateVehicleModel, userId);
    return res.status(200).json({ success: true, message: 'Cab updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.delete(id, userId);
    return res.status(200).json({ success: true, message: 'Cab removed successfully', data });
  };
}
