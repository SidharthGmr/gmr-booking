import {
  ADMIN_ROLES,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingStatus,
  CancelBookingModel,
  CreateRideBookingModel,
  CustomResponse,
  CustomerDashboardDto,
  FareEstimateDto,
  FareEstimateModel,
  ListResponseDto,
  Role,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseDateQuery, parseIntQuery } from '../utils/query.util';

/**
 * The customer's side of the API.
 *
 * Every handler here scopes itself to `req.user.userId`. There is no customer id in any
 * path or query, because an id a caller can type is an id a caller can change.
 */
export class RideController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  /** Public-ish: still behind a token, but any signed-in role may price a trip. */
  estimate = async (req: Request, res: Response): Promise<Response<CustomResponse<FareEstimateDto>>> => {
    const data = await this.unitOfService.Booking.estimate(req.body as FareEstimateModel);
    return res.status(200).json({ success: true, message: 'Fare estimated successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    // Read from the database rather than the token so the booking carries the rider's
    // current name and phone, not whatever they were when the token was minted.
    const account = await this.unitOfService.User.getUserById(userId);
    if (!account) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.createRide(req.body as CreateRideBookingModel, {
      userId,
      name: account.name,
      phone: account.phone ?? null,
      email: account.email ?? null,
    });

    return res.status(201).json({ success: true, message: `Ride ${data.bookingNumber} requested - looking for a driver`, data });
  };

  getMine = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<BookingListItemDto>>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const filters: BookingFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as BookingStatus | undefined,
        pickupFrom: parseDateQuery(req.query['pickupFrom']),
        pickupTo: parseDateQuery(req.query['pickupTo']),
        upcomingOnly: parseBoolQuery(req.query['upcomingOnly']),
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Booking.getForCustomer(userId, filters);
    return res.status(200).json({ success: true, message: 'Rides fetched successfully', data });
  };

  getActive = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto | null>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.getActiveForCustomer(userId);
    return res.status(200).json({ success: true, message: data ? 'Active ride fetched successfully' : 'No ride in progress', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.getByIdForActor(id, userId, ADMIN_ROLES.includes(req.user?.role as Role));
    return res.status(200).json({ success: true, message: 'Ride fetched successfully', data });
  };

  cancel = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.cancelOwnBooking(id, req.body as CancelBookingModel, userId);
    return res.status(200).json({ success: true, message: 'Your ride has been cancelled', data });
  };

  getDashboard = async (req: Request, res: Response): Promise<Response<CustomResponse<CustomerDashboardDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Report.getCustomerDashboard(userId);
    return res.status(200).json({ success: true, message: 'Dashboard fetched successfully', data });
  };
}
