import {
  CreateFleetBookingModel,
  CreateFleetCarModel,
  CreateFleetDriverModel,
  CustomResponse,
  FleetAvailabilityDto,
  FleetBookingDto,
  FleetBookingFilterParams,
  FleetCarDto,
  FleetCarFilterParams,
  FleetDriverDto,
  FleetDriverFilterParams,
  FleetScheduleRowDto,
  FleetTripActionModel,
  FleetTripLinkDto,
  ListResponseDto,
  ReturningEmptyDto,
  UpdateFleetBookingModel,
  UpdateFleetBookingStatusModel,
  UpdateFleetCarModel,
  UpdateFleetDriverModel,
  fleetToday,
} from '@cms/types';
import { Role } from '@prisma/client';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import IUnitOfService from '../services/interfaces/iunitof.service';
import { parseBoolQuery, parseIntQuery } from '../utils/query.util';

const INVALID_ID = { success: false as const, message: 'Invalid id' };

/**
 * The fleet manager's screens, plus the one unauthenticated route in the whole API: the
 * driver's trip link. That route is deliberately kept at the bottom of this file and
 * answers from a token rather than a session, because a fleet driver has no account.
 */
export class OwnFleetController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  /** Whoever is signed in. Null for the token routes, which have no user at all. */
  private actor(req: Request): string | null {
    return req.user?.userId ?? null;
  }

  /**
   * A fleet owner sees and touches only their own garage; the office sees it all.
   * Undefined means unscoped, which is what every admin query gets. Derived from the
   * token, never from the request, so no client can widen its own view.
   */
  private ownerScope(req: Request): string | undefined {
    return req.user?.role === Role.FLEET_OWNER ? (req.user.userId ?? undefined) : undefined;
  }

  /* ----------------------------------------------------------------- cars */

  getCars = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<FleetCarDto>>>> => {
    const filters: FleetCarFilterParams = Object.fromEntries(
      Object.entries({
        vehicleTypeId: parseIntQuery(req.query['vehicleTypeId']),
        isActive: parseBoolQuery(req.query['isActive']),
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        ownerId: this.ownerScope(req),
      }).filter(([, value]) => value !== undefined)
    );

    const data = await this.unitOfService.OwnFleet.getCars(filters);
    return res.status(200).json({ success: true, message: 'Fleet cars fetched successfully', data });
  };

  getCarById = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetCarDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.getCarById(id, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet car fetched successfully', data });
  };

  createCar = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetCarDto>>> => {
    const data = await this.unitOfService.OwnFleet.createCar(req.body as CreateFleetCarModel, this.actor(req), this.ownerScope(req));
    return res.status(201).json({ success: true, message: 'Fleet car added successfully', data });
  };

  updateCar = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetCarDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.updateCar(id, req.body as UpdateFleetCarModel, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet car updated successfully', data });
  };

  deleteCar = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetCarDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.deleteCar(id, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet car deleted successfully', data });
  };

  /* -------------------------------------------------------------- drivers */

  getDrivers = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<FleetDriverDto>>>> => {
    const filters: FleetDriverFilterParams = Object.fromEntries(
      Object.entries({
        isActive: parseBoolQuery(req.query['isActive']),
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        ownerId: this.ownerScope(req),
      }).filter(([, value]) => value !== undefined)
    );

    const data = await this.unitOfService.OwnFleet.getDrivers(filters);
    return res.status(200).json({ success: true, message: 'Fleet drivers fetched successfully', data });
  };

  getDriverById = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetDriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.getDriverById(id, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet driver fetched successfully', data });
  };

  createDriver = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetDriverDto>>> => {
    const data = await this.unitOfService.OwnFleet.createDriver(req.body as CreateFleetDriverModel, this.actor(req), this.ownerScope(req));
    return res.status(201).json({ success: true, message: 'Fleet driver added successfully', data });
  };

  updateDriver = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetDriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.updateDriver(id, req.body as UpdateFleetDriverModel, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet driver updated successfully', data });
  };

  deleteDriver = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetDriverDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.deleteDriver(id, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet driver deleted successfully', data });
  };

  /* ------------------------------------------------------------- bookings */

  getBookings = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<FleetBookingDto>>>> => {
    const filters: FleetBookingFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as FleetBookingFilterParams['status'],
        carId: parseIntQuery(req.query['carId']),
        driverId: parseIntQuery(req.query['driverId']),
        bookingDate: req.query['bookingDate'] as string | undefined,
        startDate: req.query['startDate'] as string | undefined,
        endDate: req.query['endDate'] as string | undefined,
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: parseBoolQuery(req.query['showAllRecords']),
        ownerId: this.ownerScope(req),
      }).filter(([, value]) => value !== undefined)
    );

    const data = await this.unitOfService.OwnFleet.getBookings(filters);
    return res.status(200).json({ success: true, message: 'Fleet bookings fetched successfully', data });
  };

  getBookingById = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.getBookingById(id, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Fleet booking fetched successfully', data });
  };

  createBooking = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const data = await this.unitOfService.OwnFleet.createBooking(req.body as CreateFleetBookingModel, this.actor(req), this.ownerScope(req));
    return res.status(201).json({ success: true, message: `Booking ${data.reference} confirmed`, data });
  };

  updateBooking = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.updateBooking(id, req.body as UpdateFleetBookingModel, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Booking updated successfully', data });
  };

  setBookingStatus = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const model = req.body as UpdateFleetBookingStatusModel;
    const data = await this.unitOfService.OwnFleet.setBookingStatus(id, model.status, model.cancellationReason ?? null, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Booking updated successfully', data });
  };

  rotateTripToken = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.rotateTripToken(id, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'A new trip link has been issued; the old one no longer works', data });
  };

  /* ------------------------------------------------------------ schedule */

  getSchedule = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetScheduleRowDto[]>>> => {
    // Defaults to today in the fleet's zone, so an empty query is never an empty board.
    const date = (req.query['date'] as string | undefined) || fleetToday();
    const data = await this.unitOfService.OwnFleet.getSchedule(date, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Schedule fetched successfully', data });
  };

  getAvailability = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetAvailabilityDto[]>>> => {
    const date = (req.query['date'] as string | undefined) || fleetToday();
    const isFullDay = parseBoolQuery(req.query['isFullDay']) === true;
    const startTime = req.query['startTime'] as string | undefined;
    const endTime = req.query['endTime'] as string | undefined;

    const data = await this.unitOfService.OwnFleet.getAvailability(date, isFullDay, startTime, endTime, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Availability fetched successfully', data });
  };

  /* ----------------------------------------------------- returning empty */

  getReturningEmpty = async (_req: Request, res: Response): Promise<Response<CustomResponse<ReturningEmptyDto[]>>> => {
    const data = await this.unitOfService.OwnFleet.getReturningEmpty();
    return res.status(200).json({ success: true, message: 'Returning-empty cars fetched successfully', data });
  };

  markBackAtBase = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetBookingDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.markBackAtBase(id, this.actor(req), this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Car marked back at base', data });
  };

  getReturnLegDraft = async (req: Request, res: Response): Promise<Response<CustomResponse<CreateFleetBookingModel>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json(INVALID_ID);

    const data = await this.unitOfService.OwnFleet.getReturnLegDraft(id, this.ownerScope(req));
    return res.status(200).json({ success: true, message: 'Return-leg draft ready', data });
  };

  /* ------------------------------------------------------------ trip link */

  /**
   * The driver's page. No session, no clientId: the token in the URL is the whole
   * credential, which is why it is random, rotatable and expires with the trip.
   */
  getTrip = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetTripLinkDto>>> => {
    const token = req.params['token'] as string;
    const data = await this.unitOfService.OwnFleet.getTripByToken(token);
    return res.status(200).json({ success: true, message: 'Trip fetched successfully', data });
  };

  applyTripAction = async (req: Request, res: Response): Promise<Response<CustomResponse<FleetTripLinkDto>>> => {
    const token = req.params['token'] as string;
    const model = req.body as FleetTripActionModel;
    const data = await this.unitOfService.OwnFleet.applyTripAction(token, model.action);
    return res.status(200).json({ success: true, message: 'Thanks - the office has been updated', data });
  };
}
