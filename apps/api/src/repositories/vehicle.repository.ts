import { Prisma, PrismaClient, Vehicle } from '@prisma/client';
import { VehicleListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IVehicleRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class VehicleRepository implements IVehicleRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string): Promise<Vehicle | null> {
    return this.prisma.vehicle.findUnique({ where: { id } });
  }

  findByPlateNumber(plateNumber: string): Promise<Vehicle | null> {
    return this.prisma.vehicle.findUnique({ where: { plateNumber } });
  }

  findByDriverId(driverId: string): Promise<Vehicle[]> {
    return this.prisma.vehicle.findMany({
      where: { driverId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
  }

  countByDriverId(driverId: string): Promise<number> {
    return this.prisma.vehicle.count({ where: { driverId } });
  }

  create(data: Prisma.VehicleUncheckedCreateInput, tx?: DbClient): Promise<Vehicle> {
    return (tx ?? this.prisma).vehicle.create({ data });
  }

  update(id: string, data: Prisma.VehicleUncheckedUpdateInput, tx?: DbClient): Promise<Vehicle> {
    return (tx ?? this.prisma).vehicle.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.vehicle.delete({ where: { id } });
  }

  async deactivateAllForDriver(driverId: string, tx?: DbClient): Promise<void> {
    await (tx ?? this.prisma).vehicle.updateMany({
      where: { driverId, isActive: true },
      data: { isActive: false },
    });
  }

  async findMany(
    params: VehicleListParams,
  ): Promise<FindManyResult<Vehicle & { driverName: string }>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.VehicleWhereInput = {
      type: params.type,
      isActive: params.isActive,
      ...(params.search && {
        OR: [
          { plateNumber: { contains: params.search, mode: 'insensitive' } },
          { make: { contains: params.search, mode: 'insensitive' } },
          { model: { contains: params.search, mode: 'insensitive' } },
          { driver: { user: { name: { contains: params.search, mode: 'insensitive' } } } },
        ],
      }),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.vehicle.findMany({
        where,
        include: { driver: { select: { user: { select: { name: true } } } } },
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    const items = rows.map(({ driver, ...vehicle }) => ({
      ...vehicle,
      driverName: driver.user.name,
    }));
    return { items, total };
  }
}
