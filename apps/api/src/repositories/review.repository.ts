import { Prisma, PrismaClient, Review } from '@prisma/client';
import { RATING_MAX, RATING_MIN, ReviewListParams, roundTo2 } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { reviewInclude, ReviewWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IReviewRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class ReviewRepository implements IReviewRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  create(data: Prisma.ReviewUncheckedCreateInput, tx?: DbClient): Promise<Review> {
    return (tx ?? this.prisma).review.create({ data });
  }

  findByBookingId(bookingId: string): Promise<Review | null> {
    return this.prisma.review.findUnique({ where: { bookingId } });
  }

  async findMany(params: ReviewListParams): Promise<FindManyResult<ReviewWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.ReviewWhereInput = {
      rating: params.rating,
      driverId: params.driverId,
      ...(params.search && {
        OR: [
          { comment: { contains: params.search, mode: 'insensitive' } },
          { customer: { name: { contains: params.search, mode: 'insensitive' } } },
          { driver: { user: { name: { contains: params.search, mode: 'insensitive' } } } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        include: reviewInclude,
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.review.count({ where }),
    ]);
    return { items, total };
  }

  async aggregateForDriver(
    driverId: string,
    tx?: DbClient,
  ): Promise<{ average: number; count: number }> {
    const result = await (tx ?? this.prisma).review.aggregate({
      where: { driverId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return { average: roundTo2(result._avg.rating ?? 0), count: result._count._all };
  }

  async distributionForDriver(driverId?: string): Promise<{ rating: number; count: number }[]> {
    const groups = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { driverId },
      _count: { _all: true },
    });
    const counts = new Map(groups.map((g) => [g.rating, g._count._all]));
    const distribution: { rating: number; count: number }[] = [];
    for (let rating = RATING_MAX; rating >= RATING_MIN; rating -= 1) {
      distribution.push({ rating, count: counts.get(rating) ?? 0 });
    }
    return distribution;
  }
}
