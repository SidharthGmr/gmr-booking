import { Location, Prisma, PrismaClient } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { ILocationRepository } from '../interfaces/repositories';

@injectable()
export class LocationRepository implements ILocationRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  create(data: Prisma.LocationCreateInput, tx?: DbClient): Promise<Location> {
    return (tx ?? this.prisma).location.create({ data });
  }
}
