import {
  BookingDto,
  BookingFilterParams,
  BookingListItemDto,
  BookingStatus,
  CustomResponse,
  DriverAvailabilityDto,
  DriverDto,
  DriverVehicleModel,
  DriverProfileDto,
  ListResponseDto,
  ReviewDto,
  ReviewFilterParams,
  RideRequestDto,
  UpdateDriverProfileModel,
  UpdateDriverVehicleModel,
  StatusEnum,
  UpdateRideStatusModel,
  VehicleDto,
  VehicleTypeListItemDto,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseIntQuery } from '../utils/query.util';

/**
 * The driver's side of the API.
 *
 * Like the rider's, everything resolves from `req.user.userId` to the driver record behind
 * it. No endpoint here takes a driver id: a driver can only ever act as themselves.
 */
export class DriverPortalController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getProfile = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverProfileDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.getProfile(userId);
    return res.status(200).json({ success: true, message: 'Profile fetched successfully', data });
  };

  updateProfile = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.updateOwnProfile(userId, req.body as UpdateDriverProfileModel);
    return res.status(200).json({ success: true, message: 'Profile updated successfully', data });
  };

  getAvailability = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverAvailabilityDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Driver.getOwnAvailability(userId);
    return res.status(200).json({ success: true, message: 'Availability fetched successfully', data });
  };

  setAvailability = async (req: Request, res: Response): Promise<Response<CustomResponse<DriverAvailabilityDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const isOnline = (req.body as { isOnline?: boolean }).isOnline === true;
    const data = await this.unitOfService.Driver.setOwnAvailability(userId, isOnline);
    return res.status(200).json({ success: true, message: isOnline ? 'You are online' : 'You are offline', data });
  };

  getRequests = async (req: Request, res: Response): Promise<Response<CustomResponse<RideRequestDto[]>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.getOpenRequests(userId);
    return res.status(200).json({ success: true, message: 'Ride requests fetched successfully', data });
  };

  accept = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const bookingId = parseInt(req.params['bookingId'] as string, 10);
    if (isNaN(bookingId)) return res.status(400).json({ success: false, message: 'Invalid booking id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.acceptRide(bookingId, userId);
    return res.status(200).json({ success: true, message: `Ride ${data.bookingNumber} is yours`, data });
  };

  reject = async (req: Request, res: Response): Promise<Response<CustomResponse<null>>> => {
    const bookingId = parseInt(req.params['bookingId'] as string, 10);
    if (isNaN(bookingId)) return res.status(400).json({ success: false, message: 'Invalid booking id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    await this.unitOfService.Booking.rejectRide(bookingId, userId, (req.body as { reason?: string })?.reason);
    return res.status(200).json({ success: true, message: 'Request passed on', data: null });
  };

  getActiveRide = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto | null>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.getActiveForDriver(userId);
    return res.status(200).json({ success: true, message: data ? 'Active ride fetched successfully' : 'No ride in progress', data });
  };

  getRides = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<BookingListItemDto>>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const filters: BookingFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as BookingStatus | undefined,
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Booking.getForDriver(userId, filters);
    return res.status(200).json({ success: true, message: 'Rides fetched successfully', data });
  };

  updateRideStatus = async (req: Request, res: Response): Promise<Response<CustomResponse<BookingDto>>> => {
    const bookingId = parseInt(req.params['bookingId'] as string, 10);
    if (isNaN(bookingId)) return res.status(400).json({ success: false, message: 'Invalid booking id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Booking.updateRideStatus(bookingId, req.body as UpdateRideStatusModel, userId);
    return res.status(200).json({ success: true, message: 'Ride updated successfully', data });
  };

  /* ------------------------------------------------------------------ garage */

  getVehicles = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto[]>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.getForDriverUser(userId);
    return res.status(200).json({ success: true, message: 'Vehicles fetched successfully', data });
  };

  /**
   * The cab classes a driver may file a vehicle under: published ones only. This exists so
   * the driver portal never needs the admin vehicle-type listing, which also carries drafts
   * and fleet counts that are nobody's business but the desk's.
   */
  getVehicleTypes = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleTypeListItemDto[]>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const list = await this.unitOfService.VehicleType.getAll({ status: StatusEnum.Published, showAllRecords: true });
    return res.status(200).json({ success: true, message: 'Cab classes fetched successfully', data: list.data });
  };

  addVehicle = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.createForDriverUser(userId, req.body as DriverVehicleModel);
    return res.status(201).json({ success: true, message: `${data.registrationNumber} added to your garage`, data });
  };

  updateVehicle = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const vehicleId = parseInt(req.params['vehicleId'] as string, 10);
    if (isNaN(vehicleId)) return res.status(400).json({ success: false, message: 'Invalid vehicle id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.updateForDriverUser(userId, vehicleId, req.body as UpdateDriverVehicleModel);
    return res.status(200).json({ success: true, message: 'Vehicle updated successfully', data });
  };

  setActiveVehicle = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const vehicleId = parseInt(req.params['vehicleId'] as string, 10);
    if (isNaN(vehicleId)) return res.status(400).json({ success: false, message: 'Invalid vehicle id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.setActiveForDriverUser(userId, vehicleId);
    return res.status(200).json({ success: true, message: `${data.registrationNumber} is now your active cab`, data });
  };

  removeVehicle = async (req: Request, res: Response): Promise<Response<CustomResponse<VehicleDto>>> => {
    const vehicleId = parseInt(req.params['vehicleId'] as string, 10);
    if (isNaN(vehicleId)) return res.status(400).json({ success: false, message: 'Invalid vehicle id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Vehicle.deleteForDriverUser(userId, vehicleId);
    return res.status(200).json({ success: true, message: `${data.registrationNumber} removed from your garage`, data });
  };

  getReviews = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<ReviewDto>>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const filters: ReviewFilterParams = Object.fromEntries(
      Object.entries({
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Review.getForDriverUser(userId, filters);
    return res.status(200).json({ success: true, message: 'Reviews fetched successfully', data });
  };
}
