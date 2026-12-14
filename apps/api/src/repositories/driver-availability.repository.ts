import { DriverAvailability, PrismaClient } from '@prisma/client';
import { AvailabilityStatus } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { IDriverAvailabilityRepository } from '../interfaces/repositories';

@injectable()
export class DriverAvailabilityRepository implements IDriverAvailabilityRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findByDriverId(driverId: string, tx?: DbClient): Promise<DriverAvailability | null> {
    return (tx ?? this.prisma).driverAvailability.findUnique({ where: { driverId } });
  }

  setStatus(
    driverId: string,
    status: AvailabilityStatus,
    tx?: DbClient,
  ): Promise<DriverAvailability> {
    const lastOnlineAt = status === 'OFFLINE' ? undefined : new Date();
    return (tx ?? this.prisma).driverAvailability.upsert({
      where: { driverId },
      create: { driverId, status, lastOnlineAt },
      update: { status, lastOnlineAt },
    });
  }
}
