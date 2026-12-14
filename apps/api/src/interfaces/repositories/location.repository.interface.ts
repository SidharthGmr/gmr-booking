import { Location, Prisma } from '@prisma/client';
import { DbClient } from '../../database/prisma';

export interface ILocationRepository {
  create(data: Prisma.LocationCreateInput, tx?: DbClient): Promise<Location>;
}
