import {
  BookingStatus,
  DashboardParams,
  DashboardStatsDto,
  DashboardTrendPointDto,
  roundTo2,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IDashboardRepository, IReviewRepository } from '../interfaces/repositories';
import { IDashboardService } from '../interfaces/services';
import { toBookingModel } from '../mappers/booking.mapper';

const DEFAULT_TREND_DAYS = 7;
const dayKey = (date: Date) => date.toISOString().slice(0, 10);

@injectable()
export class DashboardService implements IDashboardService {
  constructor(
    @inject(TYPES.DashboardRepository) private readonly dashboardRepository: IDashboardRepository,
    @inject(TYPES.ReviewRepository) private readonly reviewRepository: IReviewRepository,
  ) {}

  async getStats(params: DashboardParams): Promise<DashboardStatsDto> {
    const days = params.days ?? DEFAULT_TREND_DAYS;
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const [totals, bookingsByStatus, trendRows, topDrivers, recent, ratingDistribution] =
      await Promise.all([
        this.dashboardRepository.getTotals(),
        this.dashboardRepository.getBookingsByStatus(),
        this.dashboardRepository.getTrendSource(since),
        this.dashboardRepository.getTopDrivers(5),
        this.dashboardRepository.getRecentBookings(6),
        this.reviewRepository.distributionForDriver(),
      ]);

    // Pre-fill every day so the chart has no gaps on quiet days.
    const buckets = new Map<string, DashboardTrendPointDto>();
    for (let i = 0; i < days; i += 1) {
      const d = new Date(since);
      d.setUTCDate(since.getUTCDate() + i);
      buckets.set(dayKey(d), { date: dayKey(d), bookings: 0, completed: 0, revenue: 0 });
    }
    for (const row of trendRows) {
      const bucket = buckets.get(dayKey(row.createdAt));
      if (!bucket) continue;
      bucket.bookings += 1;
      if (row.status === BookingStatus.COMPLETED) {
        bucket.completed += 1;
        bucket.revenue = roundTo2(bucket.revenue + (row.finalFare ?? 0));
      }
    }

    return {
      totals,
      bookingsByStatus,
      trend: [...buckets.values()],
      topDrivers,
      ratingDistribution,
      recentBookings: recent.map((booking) => toBookingModel(booking)),
    };
  }
}
