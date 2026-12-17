import { CreateReviewModel, CustomResponse, DriverRatingSummaryDto, ListResponseDto, ReviewDto, ReviewFilterParams } from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseIntQuery } from '../utils/query.util';

export class ReviewController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<ReviewDto>>>> => {
    const data = await this.unitOfService.Review.getAll(this.filtersFrom(req));
    return res.status(200).json({ success: true, message: 'Reviews fetched successfully', data });
  };

  getForDriver = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<ReviewDto>>>> => {
    const driverId = parseInt(req.params['driverId'] as string, 10);
    if (isNaN(driverId)) return res.status(400).json({ success: false, message: 'Invalid driver id' });

    const data = await this.unitOfService.Review.getAll({ ...this.filtersFrom(req), driverId });
    return res.status(200).json({ success: true, message: 'Reviews fetched successfully', data });
  };

  getDriverSummary = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverRatingSummaryDto>>> => {
    const driverId = parseInt(req.params['driverId'] as string, 10);
    if (isNaN(driverId)) return res.status(400).json({ success: false, message: 'Invalid driver id' });

    const data = await this.unitOfService.Review.getDriverSummary(driverId);
    return res.status(200).json({ success: true, message: 'Driver rating fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<ReviewDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Review.create(req.body as CreateReviewModel, userId);
    return res.status(201).json({ success: true, message: 'Thanks - your rating has been recorded', data });
  };

  private filtersFrom(req: Request): ReviewFilterParams {
    return Object.fromEntries(
      Object.entries({
        driverId: parseIntQuery(req.query['driverId']),
        customerId: req.query['customerId'] as string | undefined,
        minRating: parseIntQuery(req.query['minRating']),
        maxRating: parseIntQuery(req.query['maxRating']),
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );
  }
}
