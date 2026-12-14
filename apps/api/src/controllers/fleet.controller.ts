import {
  CreateFleetBookingDto,
  CreateFleetCarDto,
  CreateFleetDriverDto,
  FleetAvailabilityParams,
  FleetBookingListParams,
  FleetCarListParams,
  FleetDriverListParams,
  UpdateFleetBookingDto,
  UpdateFleetBookingStatusDto,
  UpdateFleetCarDto,
  UpdateFleetDriverDto,
  UpdateFleetReturnStateDto,
} from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import {
  IFleetBookingService,
  IFleetCarService,
  IFleetDriverService,
} from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

/** Fleet endpoints: admins manage every fleet, agents only their own sub-fleet. */
@injectable()
export class FleetController {
  constructor(
    @inject(TYPES.FleetDriverService) private readonly driverService: IFleetDriverService,
    @inject(TYPES.FleetCarService) private readonly carService: IFleetCarService,
    @inject(TYPES.FleetBookingService) private readonly bookingService: IFleetBookingService,
  ) {}

  // Drivers
  listDrivers = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.list(req.user!, req.query as FleetDriverListParams));
  });

  getDriver = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.driverService.getById(req.user!, req.params.id));
  });

  createDriver = asyncHandler(async (req: Request, res: Response) => {
    const driver = await this.driverService.create(req.user!, req.body as CreateFleetDriverDto);
    sendCreated(res, driver, 'Driver added');
  });

  updateDriver = asyncHandler(async (req: Request, res: Response) => {
    const driver = await this.driverService.update(
      req.user!,
      req.params.id,
      req.body as UpdateFleetDriverDto,
    );
    sendSuccess(res, driver, 'Driver updated');
  });

  removeDriver = asyncHandler(async (req: Request, res: Response) => {
    await this.driverService.remove(req.user!, req.params.id);
    sendSuccess(res, null, 'Driver deleted');
  });

  // Cars
  listCars = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.carService.list(req.user!, req.query as FleetCarListParams));
  });

  getCar = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.carService.getById(req.user!, req.params.id));
  });

  createCar = asyncHandler(async (req: Request, res: Response) => {
    sendCreated(res, await this.carService.create(req.user!, req.body as CreateFleetCarDto), 'Car added');
  });

  updateCar = asyncHandler(async (req: Request, res: Response) => {
    const car = await this.carService.update(req.user!, req.params.id, req.body as UpdateFleetCarDto);
    sendSuccess(res, car, 'Car updated');
  });

  removeCar = asyncHandler(async (req: Request, res: Response) => {
    await this.carService.remove(req.user!, req.params.id);
    sendSuccess(res, null, 'Car deleted');
  });

  // Bookings
  listBookings = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.list(req.user!, req.query as FleetBookingListParams));
  });

  getBooking = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.getById(req.user!, req.params.id));
  });

  createBooking = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.create(
      req.user!,
      req.body as CreateFleetBookingDto,
    );
    sendCreated(res, booking, `Booking ${booking.bookingNumber} confirmed`);
  });

  updateBooking = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.update(
      req.user!,
      req.params.id,
      req.body as UpdateFleetBookingDto,
    );
    sendSuccess(res, booking, 'Booking updated');
  });

  updateBookingStatus = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.updateStatus(
      req.user!,
      req.params.id,
      req.body as UpdateFleetBookingStatusDto,
    );
    sendSuccess(res, booking, 'Booking status updated');
  });

  updateReturnState = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.updateReturnState(
      req.user!,
      req.params.id,
      req.body as UpdateFleetReturnStateDto,
    );
    sendSuccess(res, booking, `${booking.car.plateNumber} is back at base`);
  });

  regenerateLink = asyncHandler(async (req: Request, res: Response) => {
    const booking = await this.bookingService.regenerateLink(req.user!, req.params.id);
    sendSuccess(res, booking, 'New driver link created — the old link no longer works');
  });

  availability = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      await this.bookingService.availability(req.user!, req.query as FleetAvailabilityParams),
    );
  });
}
