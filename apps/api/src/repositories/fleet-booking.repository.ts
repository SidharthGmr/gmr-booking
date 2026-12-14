import { Prisma, PrismaClient } from '@prisma/client';
import { FleetBookingListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { fleetBookingInclude, FleetBookingWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import {
  BLOCKING_FLEET_STATUSES,
  FleetBookingResourceFilter,
  IFleetBookingRepository,
} from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class FleetBookingRepository implements IFleetBookingRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string, tx?: DbClient): Promise<FleetBookingWithRelations | null> {
    return (tx ?? this.prisma).fleetBooking.findUnique({
      where: { id },
      include: fleetBookingInclude,
    });
  }

  findByToken(token: string): Promise<FleetBookingWithRelations | null> {
    return this.prisma.fleetBooking.findUnique({
      where: { driverToken: token },
      include: fleetBookingInclude,
    });
  }

  async findMany(
    params: FleetBookingListParams,
    agentId?: string,
  ): Promise<FindManyResult<FleetBookingWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.FleetBookingWhereInput = {
      ...(agentId && { agentId }),
      status: params.status,
      type: params.type,
      carId: params.carId,
      driverId: params.driverId,
      returnState: params.returnState,
      ...(params.date && { bookingDate: new Date(params.date) }),
      ...(params.search && {
        OR: [
          { bookingNumber: { contains: params.search, mode: 'insensitive' } },
          { customerName: { contains: params.search, mode: 'insensitive' } },
          { customerPhone: { contains: params.search } },
          { fromAddress: { contains: params.search, mode: 'insensitive' } },
          { toAddress: { contains: params.search, mode: 'insensitive' } },
          { car: { plateNumber: { contains: params.search, mode: 'insensitive' } } },
        ],
      }),
    };
    const sort = params.sortOrder ?? 'desc';
    const [items, total] = await this.prisma.$transaction([
      this.prisma.fleetBooking.findMany({
        where,
        include: fleetBookingInclude,
        orderBy: [
          { bookingDate: sort },
          { startAt: { sort: 'asc', nulls: 'first' } },
          { createdAt: sort },
        ],
        skip,
        take,
      }),
      this.prisma.fleetBooking.count({ where }),
    ]);
    return { items, total };
  }

  findForDate(date: Date, agentId?: string): Promise<FleetBookingWithRelations[]> {
    return this.prisma.fleetBooking.findMany({
      where: { bookingDate: date, status: { not: 'CANCELLED' }, ...(agentId && { agentId }) },
      include: fleetBookingInclude,
      orderBy: [{ startAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }],
    });
  }

  findBlocking(
    filter: FleetBookingResourceFilter,
    date: Date,
    excludeId: string | undefined,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations[]> {
    return (tx ?? this.prisma).fleetBooking.findMany({
      where: {
        ...filter,
        bookingDate: date,
        status: { in: BLOCKING_FLEET_STATUSES },
        ...(excludeId && { id: { not: excludeId } }),
      },
      include: fleetBookingInclude,
    });
  }

  countUpcoming(filter: FleetBookingResourceFilter, fromDate: Date): Promise<number> {
    return this.prisma.fleetBooking.count({
      where: {
        ...filter,
        bookingDate: { gte: fromDate },
        status: { in: BLOCKING_FLEET_STATUSES },
      },
    });
  }

  countAll(filter: FleetBookingResourceFilter): Promise<number> {
    return this.prisma.fleetBooking.count({ where: filter });
  }

  create(
    data: Prisma.FleetBookingUncheckedCreateInput,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations> {
    return (tx ?? this.prisma).fleetBooking.create({ data, include: fleetBookingInclude });
  }

  update(
    id: string,
    data: Prisma.FleetBookingUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<FleetBookingWithRelations> {
    return (tx ?? this.prisma).fleetBooking.update({
      where: { id },
      data,
      include: fleetBookingInclude,
    });
  }

  async existsByNumber(bookingNumber: string, tx?: DbClient): Promise<boolean> {
    const found = await (tx ?? this.prisma).fleetBooking.findUnique({
      where: { bookingNumber },
      select: { id: true },
    });
    return Boolean(found);
  }
}
