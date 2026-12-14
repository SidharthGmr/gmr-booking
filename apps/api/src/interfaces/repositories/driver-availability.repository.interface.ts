import { DriverAvailability } from '@prisma/client';
import { AvailabilityStatus } from '@taxi/shared';
import { DbClient } from '../../database/prisma';

export interface IDriverAvailabilityRepository {
  findByDriverId(driverId: string, tx?: DbClient): Promise<DriverAvailability | null>;
  setStatus(driverId: string, status: AvailabilityStatus, tx?: DbClient): Promise<DriverAvailability>;
}
