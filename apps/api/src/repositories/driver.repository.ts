import { Prisma, PrismaClient } from '@prisma/client';
import { DriverListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { driverInclude, DriverWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IDriverRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class DriverRepository implements IDriverRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string, tx?: DbClient): Promise<DriverWithRelations | null> {
    return (tx ?? this.prisma).driver.findUnique({ where: { id }, include: driverInclude });
  }

  findByUserId(userId: string, tx?: DbClient): Promise<DriverWithRelations | null> {
    return (tx ?? this.prisma).driver.findUnique({ where: { userId }, include: driverInclude });
  }

  findByLicenseNumber(licenseNumber: string): Promise<{ id: string } | null> {
    return this.prisma.driver.findUnique({
      where: { licenseNumber: licenseNumber.toUpperCase() },
      select: { id: true },
    });
  }

  create(data: Prisma.DriverUncheckedCreateInput, tx?: DbClient): Promise<DriverWithRelations> {
    return (tx ?? this.prisma).driver.create({ data, include: driverInclude });
  }

  update(
    id: string,
    data: Prisma.DriverUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<DriverWithRelations> {
    return (tx ?? this.prisma).driver.update({ where: { id }, data, include: driverInclude });
  }

  async incrementTotalRides(id: string, tx?: DbClient): Promise<void> {
    await (tx ?? this.prisma).driver.update({
      where: { id },
      data: { totalRides: { increment: 1 } },
    });
  }

  async findMany(params: DriverListParams): Promise<FindManyResult<DriverWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.DriverWhereInput = {
      verificationStatus: params.verificationStatus,
      ...(params.availability && { availability: { status: params.availability } }),
      ...(params.search && {
        OR: [
          { licenseNumber: { contains: params.search, mode: 'insensitive' } },
          { user: { name: { contains: params.search, mode: 'insensitive' } } },
          { user: { email: { contains: params.search, mode: 'insensitive' } } },
          { user: { phone: { contains: params.search } } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.driver.findMany({
        where,
        include: driverInclude,
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.driver.count({ where }),
    ]);
    return { items, total };
  }
}
