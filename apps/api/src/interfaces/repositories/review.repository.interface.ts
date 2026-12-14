import { Prisma, Review } from '@prisma/client';
import { ReviewListParams } from '@taxi/shared';
import { ReviewWithRelations } from '../../database/prisma.includes';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface IReviewRepository {
  create(data: Prisma.ReviewUncheckedCreateInput, tx?: DbClient): Promise<Review>;
  findByBookingId(bookingId: string): Promise<Review | null>;
  findMany(params: ReviewListParams): Promise<FindManyResult<ReviewWithRelations>>;
  aggregateForDriver(driverId: string, tx?: DbClient): Promise<{ average: number; count: number }>;
  distributionForDriver(driverId?: string): Promise<{ rating: number; count: number }[]>;
}
