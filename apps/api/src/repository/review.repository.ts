import { DriverRatingSummaryDto, ListResponseDto, ReviewDto, ReviewFilterParams } from "@cms/types";
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { reviewSelect, toReviewDto } from "./booking.repository";
import { IReviewRepository } from "./interfaces/ireview.repository";

const SORTABLE_COLUMNS = new Set(['rating', 'createdAt', 'updatedAt', 'id']);

export class ReviewRepository implements IReviewRepository {
  private buildWhere(filters?: ReviewFilterParams): Prisma.ReviewWhereInput {
    const where: Prisma.ReviewWhereInput = {};
    if (!filters) return where;

    if (filters.driverId != null) where.driverId = filters.driverId;
    if (filters.customerId) where.customerId = filters.customerId;

    if (filters.minRating != null || filters.maxRating != null) {
      where.rating = {
        ...(filters.minRating != null && { gte: filters.minRating }),
        ...(filters.maxRating != null && { lte: filters.maxRating }),
      };
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      where.OR = [{ comment: match }, { booking: { bookingNumber: match } }, { driver: { name: match } }, { customer: { name: match } }];
    }

    return where;
  }

  async findAll(filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [rows, totalRecord] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: [{ [column]: direction }, { id: 'desc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: reviewSelect,
      }),
      prisma.review.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toReviewDto) };
  }

  async findByBookingId(bookingId: number): Promise<ReviewDto | null> {
    const row = await prisma.review.findUnique({ where: { bookingId }, select: reviewSelect });
    return row ? toReviewDto(row) : null;
  }

  /**
   * A driver's standing, straight from their reviews.
   *
   * The average is computed here rather than read off `Driver.rating` so the summary and
   * the breakdown can never tell two different stories; the stored column exists for lists,
   * where a per-row aggregate would be one query each.
   */
  async getDriverRatingSummary(driverId: number): Promise<DriverRatingSummaryDto> {
    const [driver, aggregate, byStar] = await Promise.all([
      prisma.driver.findUnique({ where: { id: driverId }, select: { name: true } }),
      prisma.review.aggregate({ where: { driverId }, _avg: { rating: true }, _count: { _all: true } }),
      prisma.review.groupBy({ by: ['rating'], where: { driverId }, _count: { _all: true } }),
    ]);

    const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const row of byStar) {
      const star = row.rating as 1 | 2 | 3 | 4 | 5;
      if (star >= 1 && star <= 5) breakdown[star] = row._count._all;
    }

    return {
      driverId,
      driverName: driver?.name ?? '',
      // Null, not 0, until the first review: an unrated driver has no score, which is not
      // the same as scoring nothing.
      averageRating: aggregate._avg.rating == null ? null : Math.round(aggregate._avg.rating * 100) / 100,
      reviewCount: aggregate._count._all,
      breakdown,
    };
  }
}
