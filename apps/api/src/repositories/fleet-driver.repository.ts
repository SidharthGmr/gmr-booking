import { Prisma, PrismaClient } from '@prisma/client';
import { FleetDriverListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { fleetDriverInclude, FleetDriverWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IFleetDriverRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class FleetDriverRepository implements IFleetDriverRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string, tx?: DbClient): Promise<FleetDriverWithRelations | null> {
    return (tx ?? this.prisma).fleetDriver.findUnique({
      where: { id },
      include: fleetDriverInclude,
    });
  }

  async findMany(
    params: FleetDriverListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetDriverWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.FleetDriverWhereInput = {
      isActive: params.isActive,
      ...(agentId && { agentId }),
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: 'insensitive' } },
          { phone: { contains: params.search } },
          { licenseNumber: { contains: params.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.fleetDriver.findMany({
        where,
        include: fleetDriverInclude,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        skip,
        take,
      }),
      this.prisma.fleetDriver.count({ where }),
    ]);
    return { items, total };
  }

  create(data: Prisma.FleetDriverUncheckedCreateInput): Promise<FleetDriverWithRelations> {
    return this.prisma.fleetDriver.create({ data, include: fleetDriverInclude });
  }

  update(id: string, data: Prisma.FleetDriverUpdateInput): Promise<FleetDriverWithRelations> {
    return this.prisma.fleetDriver.update({ where: { id }, data, include: fleetDriverInclude });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.fleetDriver.delete({ where: { id } });
  }

  async lock(id: string, tx: DbClient): Promise<void> {
    await tx.$queryRaw`SELECT id FROM fleet_drivers WHERE id = ${id}::uuid FOR UPDATE`;
  }
}
