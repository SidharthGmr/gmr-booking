import { BookingStatus, DashboardTopDriverDto, DashboardTotalsDto } from '@taxi/shared';
import { BookingWithRelations } from '../../database/prisma.includes';

export interface TrendSourceRow {
  createdAt: Date;
  status: BookingStatus;
  finalFare: number | null;
}

export interface IDashboardRepository {
  getTotals(): Promise<DashboardTotalsDto>;
  getBookingsByStatus(): Promise<Record<BookingStatus, number>>;
  getTrendSource(since: Date): Promise<TrendSourceRow[]>;
  getTopDrivers(limit: number): Promise<DashboardTopDriverDto[]>;
  getRecentBookings(limit: number): Promise<BookingWithRelations[]>;
}
