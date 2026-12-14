import {
  CreateFareRuleDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  UpdateFareRuleDto,
} from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IFareService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

@injectable()
export class FareRuleController {
  constructor(@inject(TYPES.FareService) private readonly fareService: IFareService) {}

  getActive = asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(res, await this.fareService.getActive());
  });

  estimate = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.fareService.estimate(req.body as FareEstimateRequestDto));
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.fareService.list(req.query as FareRuleListParams));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.fareService.getById(req.params.id));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    sendCreated(res, await this.fareService.create(req.body as CreateFareRuleDto), 'Fare rule created');
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const rule = await this.fareService.update(req.params.id, req.body as UpdateFareRuleDto);
    sendSuccess(res, rule, 'Fare rule updated');
  });

  activate = asyncHandler(async (req: Request, res: Response) => {
    const rule = await this.fareService.activate(req.params.id);
    sendSuccess(res, rule, `"${rule.name}" is now the active fare`);
  });

  remove = asyncHandler(async (req: Request, res: Response) => {
    await this.fareService.remove(req.params.id);
    sendSuccess(res, null, 'Fare rule deleted');
  });
}
