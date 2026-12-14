import { CreateReviewDto, ReviewListParams } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IReviewService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

@injectable()
export class ReviewController {
  constructor(@inject(TYPES.ReviewService) private readonly reviewService: IReviewService) {}

  create = asyncHandler(async (req: Request, res: Response) => {
    const review = await this.reviewService.create(req.user!.id, req.body as CreateReviewDto);
    sendCreated(res, review, 'Thanks for rating your ride!');
  });

  listMine = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.reviewService.listForDriverUser(
      req.user!.id,
      req.query as ReviewListParams,
    );
    sendSuccess(res, result);
  });

  mySummary = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.reviewService.getSummaryForDriverUser(req.user!.id));
  });

  listAll = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.reviewService.listAll(req.query as ReviewListParams));
  });
}
