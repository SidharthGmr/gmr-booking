import { PrismaClient } from '@prisma/client';
import {
  ACTIVE_BOOKING_STATUSES,
  AvailabilityStatus,
  BookingStatus,
  DashboardTopDriverDto,
  DashboardTotalsDto,
  PaymentStatus,
  roundTo2,
  UserRole,
  VerificationStatus,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { bookingInclude, BookingWithRelations } from '../database/prisma.includes';
import { IDashboardRepository, TrendSourceRow } from '../interfaces/repositories';

@injectable()
export class DashboardRepository implements IDashboardRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  async getTotals(): Promise<DashboardTotalsDto> {
    const p = this.prisma;
    const [
      customers,
      drivers,
      verifiedDrivers,
      pendingDrivers,
      onlineDrivers,
      vehicles,
      bookings,
      activeBookings,
      completedBookings,
      cancelledBookings,
      revenue,
      pendingPayments,
      rating,
    ] = await p.$transaction([
      p.user.count({ where: { role: UserRole.CUSTOMER } }),
      p.driver.count(),
      p.driver.count({ where: { verificationStatus: VerificationStatus.VERIFIED } }),
      p.driver.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
      p.driverAvailability.count({
        where: { status: { in: [AvailabilityStatus.ONLINE, AvailabilityStatus.ON_TRIP] } },
      }),
      p.vehicle.count(),
      p.booking.count(),
      p.booking.count({ where: { status: { in: ACTIVE_BOOKING_STATUSES } } }),
      p.booking.count({ where: { status: BookingStatus.COMPLETED } }),
      p.booking.count({ where: { status: BookingStatus.CANCELLED } }),
      p.payment.aggregate({ where: { status: PaymentStatus.PAID }, _sum: { amount: true } }),
      p.payment.count({ where: { status: PaymentStatus.PENDING } }),
      p.review.aggregate({ _avg: { rating: true } }),
    ]);

    return {
      customers,
      drivers,
      verifiedDrivers,
      pendingDrivers,
      onlineDrivers,
      vehicles,
      bookings,
      activeBookings,
      completedBookings,
      cancelledBookings,
      revenue: Number(revenue._sum.amount ?? 0),
      pendingPayments,
      averageRating: roundTo2(rating._avg.rating ?? 0),
    };
  }

  async getBookingsByStatus(): Promise<Record<BookingStatus, number>> {
    const groups = await this.prisma.booking.groupBy({ by: ['status'], _count: { _all: true } });
    const result = Object.values(BookingStatus).reduce(
      (acc, status) => ({ ...acc, [status]: 0 }),
      {} as Record<BookingStatus, number>,
    );
    for (const group of groups) result[group.status] = group._count._all;
    return result;
  }

  async getTrendSource(since: Date): Promise<TrendSourceRow[]> {
    const rows = await this.prisma.booking.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, status: true, finalFare: true },
    });
    return rows.map((r) => ({
      createdAt: r.createdAt,
      status: r.status,
      finalFare: r.finalFare === null ? null : Number(r.finalFare),
    }));
  }

  async getTopDrivers(limit: number): Promise<DashboardTopDriverDto[]> {
    const drivers = await this.prisma.driver.findMany({
      where: { totalRides: { gt: 0 } },
      orderBy: [{ totalRides: 'desc' }, { averageRating: 'desc' }],
      take: limit,
      include: { user: { select: { name: true } } },
    });
    return drivers.map((d) => ({
      driverId: d.id,
      name: d.user.name,
      totalRides: d.totalRides,
      averageRating: Number(d.averageRating),
    }));
  }

  getRecentBookings(limit: number): Promise<BookingWithRelations[]> {
    return this.prisma.booking.findMany({
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
