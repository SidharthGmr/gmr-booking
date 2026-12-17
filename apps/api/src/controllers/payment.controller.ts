import {
  ADMIN_ROLES,
  ConfirmCashPaymentModel,
  CustomResponse,
  ListResponseDto,
  PaymentDto,
  PaymentFilterParams,
  PaymentListItemDto,
  PaymentMode,
  PaymentStatus,
  PaymentSummaryDto,
  Role,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseDateQuery, parseIntQuery } from '../utils/query.util';

/** Whether this request is being made by someone who runs the business. */
const isAdmin = (req: Request): boolean => ADMIN_ROLES.includes(req.user?.role as Role);

export class PaymentController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<PaymentListItemDto>>>> => {
    const data = await this.unitOfService.Payment.getAll(this.filtersFrom(req));
    return res.status(200).json({ success: true, message: 'Payments fetched successfully', data });
  };

  /** The signed-in rider's own receipts. Mounted under /rides, not on the admin ledger. */
  getMine = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<PaymentListItemDto>>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Payment.getForCustomer(userId, this.filtersFrom(req));
    return res.status(200).json({ success: true, message: 'Payments fetched successfully', data });
  };

  getSummary = async (req: Request, res: Response): Promise<Response<CustomResponse<PaymentSummaryDto>>> => {
    const data = await this.unitOfService.Payment.getSummary(this.filtersFrom(req));
    return res.status(200).json({ success: true, message: 'Payment summary fetched successfully', data });
  };

  getForBooking = async (req: Request, res: Response): Promise<Response<CustomResponse<PaymentDto>>> => {
    const bookingId = parseInt(req.params['bookingId'] as string, 10);
    if (isNaN(bookingId)) return res.status(400).json({ success: false, message: 'Invalid booking id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Payment.getForBookingAs(bookingId, userId, isAdmin(req));
    return res.status(200).json({ success: true, message: 'Payment fetched successfully', data });
  };

  confirmCash = async (req: Request, res: Response): Promise<Response<CustomResponse<PaymentDto>>> => {
    const bookingId = parseInt(req.params['bookingId'] as string, 10);
    if (isNaN(bookingId)) return res.status(400).json({ success: false, message: 'Invalid booking id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Payment.confirmCash(bookingId, req.body as ConfirmCashPaymentModel, userId, isAdmin(req));
    return res.status(200).json({ success: true, message: `₹${data.amount} recorded as collected`, data });
  };

  private filtersFrom(req: Request): PaymentFilterParams {
    return Object.fromEntries(
      Object.entries({
        status: req.query['status'] as PaymentStatus | undefined,
        paymentMethod: req.query['paymentMethod'] as PaymentMode | undefined,
        driverId: parseIntQuery(req.query['driverId']),
        collectedFrom: parseDateQuery(req.query['collectedFrom']),
        collectedTo: parseDateQuery(req.query['collectedTo']),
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
