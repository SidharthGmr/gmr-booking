import { DRIVER_TRIP_ACTION_LABELS, DriverTripActionDto } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IFleetBookingService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

/** Public endpoints behind a fleet driver's no-login trip link. */
@injectable()
export class DriverTripController {
  constructor(
    @inject(TYPES.FleetBookingService) private readonly bookingService: IFleetBookingService,
  ) {}

  getTrip = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.bookingService.getDriverTrip(req.params.token));
  });

  action = asyncHandler(async (req: Request, res: Response) => {
    const { action } = req.body as DriverTripActionDto;
    const trip = await this.bookingService.driverAction(req.params.token, action);
    sendSuccess(res, trip, `${DRIVER_TRIP_ACTION_LABELS[action]} — saved`);
  });
}
