import { Prisma, PrismaClient } from '@prisma/client';
import {
  ACTIVE_BOOKING_STATUSES,
  BookingListParams,
  BookingStatus,
  DRIVER_ACTIVE_BOOKING_STATUSES,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { bookingInclude, BookingWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { BookingScope, IBookingRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

const startOfDay = (value: string) => new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value);
const endOfDay = (value: string) => new Date(value.length === 10 ? `${value}T23:59:59.999Z` : value);

@injectable()
export class BookingRepository implements IBookingRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  create(data: Prisma.BookingUncheckedCreateInput, tx?: DbClient): Promise<BookingWithRelations> {
    return (tx ?? this.prisma).booking.create({ data, include: bookingInclude });
  }

  findById(id: string, tx?: DbClient): Promise<BookingWithRelations | null> {
    return (tx ?? this.prisma).booking.findUnique({ where: { id }, include: bookingInclude });
  }

  async findMany(
    params: BookingListParams,
    scope: BookingScope = {},
  ): Promise<FindManyResult<BookingWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const createdAt: Prisma.DateTimeFilter = {};
    if (params.from) createdAt.gte = startOfDay(params.from);
    if (params.to) createdAt.lte = endOfDay(params.to);

    const where: Prisma.BookingWhereInput = {
      customerId: scope.customerId,
      driverId: scope.driverId,
      status: params.status,
      ...(Object.keys(createdAt).length > 0 && { createdAt }),
      ...(params.search && {
        OR: [
          { bookingNumber: { contains: params.search, mode: 'insensitive' } },
          { pickupLocation: { address: { contains: params.search, mode: 'insensitive' } } },
          { dropoffLocation: { address: { contains: params.search, mode: 'insensitive' } } },
          { customer: { name: { contains: params.search, mode: 'insensitive' } } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { items, total };
  }

  findActiveForCustomer(customerId: string): Promise<BookingWithRelations | null> {
    return this.prisma.booking.findFirst({
      where: { customerId, status: { in: ACTIVE_BOOKING_STATUSES } },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  findActiveForDriver(driverId: string): Promise<BookingWithRelations | null> {
    return this.prisma.booking.findFirst({
      where: { driverId, status: { in: DRIVER_ACTIVE_BOOKING_STATUSES } },
      include: bookingInclude,
      orderBy: { acceptedAt: 'desc' },
    });
  }

  findOpenRequests(driverId: string, since: Date, limit: number): Promise<BookingWithRelations[]> {
    return this.prisma.booking.findMany({
      where: {
        status: BookingStatus.REQUESTED,
        driverId: null,
        requestedAt: { gte: since },
        rejections: { none: { driverId } },
      },
      include: bookingInclude,
      orderBy: { requestedAt: 'asc' },
      take: limit,
    });
  }

  async assignDriver(
    id: string,
    driverId: string,
    vehicleId: string,
    tx?: DbClient,
  ): Promise<boolean> {
    // Conditional update = optimistic lock: only one concurrent accept can match.
    const { count } = await (tx ?? this.prisma).booking.updateMany({
      where: { id, status: BookingStatus.REQUESTED, driverId: null },
      data: { driverId, vehicleId, status: BookingStatus.ACCEPTED, acceptedAt: new Date() },
    });
    return count === 1;
  }

  update(
    id: string,
    data: Prisma.BookingUncheckedUpdateInput,
    tx?: DbClient,
  ): Promise<BookingWithRelations> {
    return (tx ?? this.prisma).booking.update({ where: { id }, data, include: bookingInclude });
  }

  async expireStaleRequests(cutoff: Date): Promise<number> {
    const { count } = await this.prisma.booking.updateMany({
      where: { status: BookingStatus.REQUESTED, driverId: null, requestedAt: { lt: cutoff } },
      data: {
        status: BookingStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: 'No driver accepted the request in time. Please try again.',
      },
    });
    return count;
  }

  async addRejection(bookingId: string, driverId: string): Promise<void> {
    await this.prisma.bookingRejection.createMany({
      data: [{ bookingId, driverId }],
      skipDuplicates: true,
    });
  }

  async getDriverEarnings(
    driverId: string,
    since?: Date,
  ): Promise<{ rides: number; earnings: number }> {
    const result = await this.prisma.booking.aggregate({
      where: {
        driverId,
        status: BookingStatus.COMPLETED,
        ...(since && { completedAt: { gte: since } }),
      },
      _sum: { finalFare: true },
      _count: { _all: true },
    });
    return { rides: result._count._all, earnings: Number(result._sum.finalFare ?? 0) };
  }
}
