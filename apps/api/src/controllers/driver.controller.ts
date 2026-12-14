import {
  DriverListParams,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerifyDriverDto,
} from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IDriverService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

@injectable()
export class DriverController {
  constructor(@inject(TYPES.DriverService) private readonly driverService: IDriverService) {}

  getMyProfile = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.getMyProfile(req.user!.id));
  });

  updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
    const driver = await this.driverService.updateMyProfile(
      req.user!.id,
      req.body as UpdateDriverProfileDto,
    );
    sendSuccess(res, driver, 'Driver profile updated');
  });

  updateAvailability = asyncHandler(async (req: Request, res: Response) => {
    const dto = req.body as UpdateAvailabilityDto;
    const driver = await this.driverService.updateAvailability(req.user!.id, dto);
    sendSuccess(res, driver, dto.status === 'ONLINE' ? 'You are now online' : 'You are now offline');
  });

  getMyStats = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.getMyStats(req.user!.id));
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.list(req.query as DriverListParams));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.getById(req.params.id));
  });

  verify = asyncHandler(async (req: Request, res: Response) => {
    const dto = req.body as VerifyDriverDto;
    const driver = await this.driverService.verify(req.params.id, dto);
    sendSuccess(res, driver, dto.status === 'VERIFIED' ? 'Driver verified' : 'Driver rejected');
  });
}
