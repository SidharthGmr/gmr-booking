import { CreateVehicleDto, UpdateVehicleDto, VehicleListParams } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IVehicleService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

@injectable()
export class VehicleController {
  constructor(@inject(TYPES.VehicleService) private readonly vehicleService: IVehicleService) {}

  listMine = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.vehicleService.listMine(req.user!.id));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const vehicle = await this.vehicleService.create(req.user!.id, req.body as CreateVehicleDto);
    sendCreated(res, vehicle, 'Vehicle added');
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const vehicle = await this.vehicleService.update(
      req.user!,
      req.params.id,
      req.body as UpdateVehicleDto,
    );
    sendSuccess(res, vehicle, 'Vehicle updated');
  });

  activate = asyncHandler(async (req: Request, res: Response) => {
    const vehicle = await this.vehicleService.activate(req.user!.id, req.params.id);
    sendSuccess(res, vehicle, `${vehicle.make} ${vehicle.model} is now your active vehicle`);
  });

  remove = asyncHandler(async (req: Request, res: Response) => {
    await this.vehicleService.remove(req.user!, req.params.id);
    sendSuccess(res, null, 'Vehicle removed');
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.vehicleService.list(req.query as VehicleListParams));
  });
}
