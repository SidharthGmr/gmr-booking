import { AdminAlertListParams } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IAdminAlertService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

@injectable()
export class AdminAlertController {
  constructor(@inject(TYPES.AdminAlertService) private readonly alertService: IAdminAlertService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.alertService.list(req.query as AdminAlertListParams));
  });

  markRead = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.alertService.markRead(req.params.id));
  });

  markAllRead = asyncHandler(async (_req: Request, res: Response) => {
    const count = await this.alertService.markAllRead();
    sendSuccess(res, { count }, 'All alerts marked as read');
  });
}
