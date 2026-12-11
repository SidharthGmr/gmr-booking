import {
  CreateDriverModel,
  CustomResponse,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  DriverRatingSummaryDto,
  DriverStatus,
  DriverVerificationModel,
  ListResponseDto,
  UpdateDriverModel,
  VerificationStatus,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseDateQuery, parseIntQuery } from '../utils/query.util';

export class DriverController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.create(req.body as CreateDriverModel, userId);
    return res.status(201).json({ success: true, message: 'Driver added successfully', data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<DriverListItemDto>>>> => {
    const filters: DriverFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as DriverStatus | undefined,
        city: req.query['city'] as string | undefined,
        verificationStatus: req.query['verificationStatus'] as VerificationStatus | undefined,
        onlineOnly: parseBoolQuery(req.query['onlineOnly']),
        licenceExpiringSoon: parseBoolQuery(req.query['licenceExpiringSoon']),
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

    const data = await this.unitOfService.Driver.getAll(filters);
    return res.status(200).json({ success: true, message: 'Drivers fetched successfully', data });
  };

  // Deliberately before `/:id` in the router: "options" would otherwise parse as an id.
  getOptions = async (_req: Request, res: Response): Promise<Response<CustomResponse<DriverOptionDto[]>>> => {
    const data = await this.unitOfService.Driver.getOptions();
    return res.status(200).json({ success: true, message: 'Drivers fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Driver.getById(id);
    return res.status(200).json({ success: true, message: 'Driver fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.update(id, req.body as UpdateDriverModel, userId);
    return res.status(200).json({ success: true, message: 'Driver updated successfully', data });
  };

  /**
   * Approving or rejecting a driver's application.
   *
   * The only place `verificationStatus` can be written. A driver editing their own profile
   * cannot reach it, which is the point: an unverified licence stays unverified until
   * somebody with the authority to has looked at it.
   */
  setVerification = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.setVerification(id, req.body as DriverVerificationModel, userId);
    return res.status(200).json({ success: true, message: `Driver marked ${data.verificationStatus.toLowerCase()}`, data });
  };

  /** A driver's average rating and star breakdown, for the admin's driver screen. */
  getRating = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverRatingSummaryDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Review.getDriverSummary(id);
    return res.status(200).json({ success: true, message: 'Driver rating fetched successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.delete(id, userId);
    return res.status(200).json({ success: true, message: 'Driver removed successfully', data });
  };
}
