import { Prisma } from '@prisma/client';
import { DriverListParams } from '@taxi/shared';
import { DriverWithRelations } from '../../database/prisma.includes';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface IDriverRepository {
  findById(id: string, tx?: DbClient): Promise<DriverWithRelations | null>;
  findByUserId(userId: string, tx?: DbClient): Promise<DriverWithRelations | null>;
  findByLicenseNumber(licenseNumber: string): Promise<{ id: string } | null>;
  create(data: Prisma.DriverUncheckedCreateInput, tx?: DbClient): Promise<DriverWithRelations>;
  update(
    id: string,
    data: Prisma.DriverUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<DriverWithRelations>;
  incrementTotalRides(id: string, tx?: DbClient): Promise<void>;
  findMany(params: DriverListParams): Promise<FindManyResult<DriverWithRelations>>;
}
