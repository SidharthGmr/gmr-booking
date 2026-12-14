import { PaymentListParams, UpdatePaymentStatusDto } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IPaymentService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

@injectable()
export class PaymentController {
  constructor(@inject(TYPES.PaymentService) private readonly paymentService: IPaymentService) {}

  listMine = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.paymentService.listMine(req.user!, req.query as PaymentListParams));
  });

  listAll = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.paymentService.listAll(req.query as PaymentListParams));
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const payment = await this.paymentService.updateStatus(
      req.user!,
      req.params.id,
      req.body as UpdatePaymentStatusDto,
    );
    sendSuccess(res, payment, 'Payment status updated');
  });
}
