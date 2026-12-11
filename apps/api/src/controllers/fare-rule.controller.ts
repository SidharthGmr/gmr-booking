import {
  CreateFareRuleModel,
  CustomResponse,
  FareRuleDto,
  FareRuleFilterParams,
  ListResponseDto,
  UpdateFareRuleModel,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseIntQuery } from '../utils/query.util';

export class FareRuleController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<FareRuleDto>>>> => {
    const filters: FareRuleFilterParams = Object.fromEntries(
      Object.entries({
        vehicleTypeId: parseIntQuery(req.query['vehicleTypeId']),
        isActive: parseBoolQuery(req.query['isActive']),
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.FareRule.getAll(filters);
    return res.status(200).json({ success: true, message: 'Fare rules fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<FareRuleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.FareRule.getById(id);
    return res.status(200).json({ success: true, message: 'Fare rule fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<FareRuleDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.FareRule.create(req.body as CreateFareRuleModel, userId);
    return res.status(201).json({ success: true, message: 'Fare rule created successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<FareRuleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.FareRule.update(id, req.body as UpdateFareRuleModel, userId);
    return res.status(200).json({ success: true, message: 'Fare rule updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<FareRuleDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.FareRule.delete(id);
    return res.status(200).json({ success: true, message: 'Fare rule deleted successfully', data });
  };
}
