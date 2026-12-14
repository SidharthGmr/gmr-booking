import { DashboardParams } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IDashboardService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

@injectable()
export class DashboardController {
  constructor(
    @inject(TYPES.DashboardService) private readonly dashboardService: IDashboardService,
  ) {}

  getStats = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.dashboardService.getStats(req.query as DashboardParams));
  });
}
