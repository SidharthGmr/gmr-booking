import { Prisma, PrismaClient } from '@prisma/client';
import { FleetCarListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { fleetCarInclude, FleetCarWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IFleetCarRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class FleetCarRepository implements IFleetCarRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string, tx?: DbClient): Promise<FleetCarWithRelations | null> {
    return (tx ?? this.prisma).fleetCar.findUnique({ where: { id }, include: fleetCarInclude });
  }

  async findMany(
    params: FleetCarListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetCarWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.FleetCarWhereInput = {
      isActive: params.isActive,
      type: params.type,
      ...(agentId && { agentId }),
      ...(params.search && {
        OR: [
          { make: { contains: params.search, mode: 'insensitive' } },
          { model: { contains: params.search, mode: 'insensitive' } },
          { plateNumber: { contains: params.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.fleetCar.findMany({
        where,
        include: fleetCarInclude,
        orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
        skip,
        take,
      }),
      this.prisma.fleetCar.count({ where }),
    ]);
    return { items, total };
  }

  findForSchedule(alsoInclude: string[], agentId?: string): Promise<FleetCarWithRelations[]> {
    return this.prisma.fleetCar.findMany({
      where: {
        OR: [{ isActive: true }, { id: { in: alsoInclude } }],
        ...(agentId && { agentId }),
      },
      include: fleetCarInclude,
      orderBy: { createdAt: 'asc' },
    });
  }

  create(data: Prisma.FleetCarUncheckedCreateInput): Promise<FleetCarWithRelations> {
    return this.prisma.fleetCar.create({ data, include: fleetCarInclude });
  }

  update(id: string, data: Prisma.FleetCarUncheckedUpdateInput): Promise<FleetCarWithRelations> {
    return this.prisma.fleetCar.update({ where: { id }, data, include: fleetCarInclude });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.fleetCar.delete({ where: { id } });
  }

  async lock(id: string, tx: DbClient): Promise<void> {
    await tx.$queryRaw`SELECT id FROM fleet_cars WHERE id = ${id}::uuid FOR UPDATE`;
  }
}
