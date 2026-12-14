import { Prisma, Vehicle } from '@prisma/client';
import { VehicleListParams } from '@taxi/shared';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface IVehicleRepository {
  findById(id: string): Promise<Vehicle | null>;
  findByPlateNumber(plateNumber: string): Promise<Vehicle | null>;
  findByDriverId(driverId: string): Promise<Vehicle[]>;
  countByDriverId(driverId: string): Promise<number>;
  create(data: Prisma.VehicleUncheckedCreateInput, tx?: DbClient): Promise<Vehicle>;
  update(id: string, data: Prisma.VehicleUncheckedUpdateInput, tx?: DbClient): Promise<Vehicle>;
  delete(id: string): Promise<void>;
  deactivateAllForDriver(driverId: string, tx?: DbClient): Promise<void>;
  findMany(params: VehicleListParams): Promise<FindManyResult<Vehicle & { driverName: string }>>;
}
