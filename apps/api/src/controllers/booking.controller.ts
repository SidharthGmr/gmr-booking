import {
  BOOKING_STATUS_LABELS,
  BookingListParams,
  CancelBookingDto,
  CreateBookingDto,
  UpdateBookingStatusDto,
} from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IBookingService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

@injectable()
export class BookingController {
  constructor(@inject(TYPES.BookingService) private readonly bookingService: IBookingService) {}

  create = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.create(req.user!.id, req.body as CreateBookingDto);
    sendCreated(res, booking, 'Ride requested — we are finding you a driver');
  });

  listMine = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.bookingService.listForCustomer(
      req.user!.id,
      req.query as BookingListParams,
    );
    sendSuccess(res, result);
  });

  getActive = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.getActive(req.user!));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.getById(req.user!, req.params.id));
  });

  cancel = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.cancel(
      req.user!,
      req.params.id,
      req.body as CancelBookingDto,
    );
    sendSuccess(res, booking, 'Ride cancelled');
  });

  listOpenRequests = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.listOpenRequests(req.user!.id));
  });

  listForDriver = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.bookingService.listForDriver(
      req.user!.id,
      req.query as BookingListParams,
    );
    sendSuccess(res, result);
  });

  accept = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.accept(req.user!.id, req.params.id);
    sendSuccess(res, booking, 'Ride accepted — head to the pickup point');
  });

  reject = asyncHandler(async (req: Request, res: Response) => {
    await this.bookingService.reject(req.user!.id, req.params.id);
    sendSuccess(res, null, 'Ride request declined');
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const dto = req.body as UpdateBookingStatusDto;
    const booking = await this.bookingService.updateStatus(req.user!.id, req.params.id, dto);
    sendSuccess(res, booking, `Ride updated: ${BOOKING_STATUS_LABELS[booking.status]}`);
  });

  listAll = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.listAll(req.query as BookingListParams));
  });
}
