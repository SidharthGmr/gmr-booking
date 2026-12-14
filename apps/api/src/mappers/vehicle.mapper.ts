import { Vehicle } from '@prisma/client';
import { IVehicle } from '@taxi/shared';
import { toIso } from '../utils/serialize';

export const toVehicleModel = (vehicle: Vehicle): IVehicle => ({
  id: vehicle.id,
  driverId: vehicle.driverId,
  make: vehicle.make,
  model: vehicle.model,
  year: vehicle.year,
  color: vehicle.color,
  plateNumber: vehicle.plateNumber,
  type: vehicle.type,
  seats: vehicle.seats,
  isActive: vehicle.isActive,
  createdAt: toIso(vehicle.createdAt),
  updatedAt: toIso(vehicle.updatedAt),
});
