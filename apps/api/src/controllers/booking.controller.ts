import {
  AssignBookingModel,
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingStatus,
  BookingSummaryDto,
  CreateBookingModel,
  CustomResponse,
  FareQuoteDto,
  FareQuoteModel,
  ListResponseDto,
  PaymentStatus,
  TripType,
  UpdateBookingModel,
  UpdateBookingStatusModel,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseDateQuery, parseIntQuery } from '../utils/query.util';

export class BookingController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.create(req.body as CreateBookingModel, userId);
    return res.status(201).json({ success: true, message: `Booking ${data.bookingNumber} created successfully`, data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<BookingListItemDto>>>> => {
    const filters: BookingFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as BookingStatus | undefined,
        tripType: req.query['tripType'] as TripType | undefined,
        paymentStatus: req.query['paymentStatus'] as PaymentStatus | undefined,
        vehicleTypeId: parseIntQuery(req.query['vehicleTypeId']),
        driverId: parseIntQuery(req.query['driverId']),
        vehicleId: parseIntQuery(req.query['vehicleId']),
        pickupFrom: parseDateQuery(req.query['pickupFrom']),
        pickupTo: parseDateQuery(req.query['pickupTo']),
        upcomingOnly: parseBoolQuery(req.query['upcomingOnly']),
        todayOnly: parseBoolQuery(req.query['todayOnly']),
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

    const data = await this.unitOfService.Booking.getAll(filters);
    return res.status(200).json({ success: true, message: 'Bookings fetched successfully', data });
  };

  // Mounted before `/:id` so "summary" is not parsed as an id.
  getSummary = async (_req: Request, res: Response): Promise<Response<CustomResponse<BookingSummaryDto>>> => {
    const data = await this.unitOfService.Booking.getSummary();
    return res.status(200).json({ success: true, message: 'Booking summary fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Booking.getById(id);
    return res.status(200).json({ success: true, message: 'Booking fetched successfully', data });
  };

  getByNumber = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const bookingNumber = (req.params['bookingNumber'] as string | undefined)?.trim().toUpperCase();
    if (!bookingNumber) return res.status(400).json({ success: false, message: 'Invalid booking number' });

    const data = await this.unitOfService.Booking.getByNumber(bookingNumber);
    return res.status(200).json({ success: true, message: 'Booking fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.update(id, req.body as UpdateBookingModel, userId);
    return res.status(200).json({ success: true, message: 'Booking updated successfully', data });
  };

  assign = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.assign(id, req.body as AssignBookingModel, userId);
    return res.status(200).json({ success: true, message: 'Driver and cab assigned successfully', data });
  };

  changeStatus = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.changeStatus(id, req.body as UpdateBookingStatusModel, userId);
    return res.status(200).json({ success: true, message: 'Booking status updated successfully', data });
  };

  quoteFare = async (req: Request, res: Response): Promise<Response<CustomResponse<FareQuoteDto>>> => {
    const data = await this.unitOfService.Booking.quoteFare(req.body as FareQuoteModel);
    return res.status(200).json({ success: true, message: 'Fare quoted successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.delete(id, userId);
    return res.status(200).json({ success: true, message: 'Booking deleted successfully', data });
  };
}
