import {
  AdminDashboardDto,
  AdminReportDto,
  BookingActivityPointDto,
  CustomerDashboardDto,
  DriverPerformanceDto,
  ReportFilterParams,
  VehicleTypePerformanceDto,
} from "@cms/types";
import { BookingStatus, PaymentStatus, Prisma, Role, Status, VehicleStatus, VerificationStatus } from "@prisma/client";
import prisma from "../config/prisma";
import { toNumber } from "../utils/decimal.util";
import { IReportRepository } from "./interfaces/ireport.repository";

/** How many days of history the dashboard's activity chart draws. */
const ACTIVITY_DAYS = 14;

/** The default report window when the caller gives no dates. */
const DEFAULT_REPORT_DAYS = 30;

/** Roles that mean "this account rides"; `USER` predates `CUSTOMER` and means the same. */
const CUSTOMER_DB_ROLES: Role[] = [Role.CUSTOMER, Role.USER];

/** Bookings still in play - not finished, not called off. */
const OPEN_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.ASSIGNED,
  BookingStatus.ARRIVED,
  BookingStatus.ON_TRIP,
];

const startOfDay = (date: Date): Date => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

/** `YYYY-MM-DD` in server local time, which is the day the chart buckets by. */
const isoDate = (date: Date): string => {
  const copy = startOfDay(date);
  return `${copy.getFullYear()}-${String(copy.getMonth() + 1).padStart(2, '0')}-${String(copy.getDate()).padStart(2, '0')}`;
};

/**
 * Runs queries a few at a time instead of all at once.
 *
 * A dashboard is a dozen-odd independent counts, and firing them together is the obvious
 * thing to do - but the database is a pooled remote instance, and a burst that size can
 * exhaust the client pool and come back as "Can't reach database server" on a database
 * that is perfectly healthy. Five at a time keeps the page fast and the pool intact.
 */
async function inBatches<T>(tasks: (() => Promise<T>)[], size = 5): Promise<T[]> {
  const results: T[] = [];
  for (let i = 0; i < tasks.length; i += size) {
    results.push(...(await Promise.all(tasks.slice(i, i + size).map((run) => run()))));
  }
  return results;
}

export class ReportRepository implements IReportRepository {
  async getAdminDashboard(): Promise<AdminDashboardDto> {
    const now = new Date();
    const todayStart = startOfDay(now);
    const tomorrow = new Date(todayStart);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const monthAgo = new Date(now);
    monthAgo.setDate(monthAgo.getDate() - 30);

    const liveBooking = { deletedAt: null };

    const [
      customerTotal,
      customerActive,
      customerNew,
      driversByVerification,
      driverTotal,
      driversOnline,
      vehicleTotal,
      vehicleActive,
      vehicleTypes,
      bookingsByStatus,
      bookingTotal,
      bookingsToday,
      paymentsCollected,
      paymentsOutstanding,
      paidCount,
      unpaidCount,
      reviewAggregate,
    ] = (await inBatches<unknown>([
      () => prisma.users.count({ where: { role: { in: CUSTOMER_DB_ROLES } } }),
      () => prisma.users.count({ where: { role: { in: CUSTOMER_DB_ROLES }, isActive: true } }),
      () => prisma.users.count({ where: { role: { in: CUSTOMER_DB_ROLES }, createdAt: { gte: monthAgo } } }),
      () => prisma.driver.groupBy({ by: ['verificationStatus'], where: { deletedAt: null }, _count: { _all: true } }),
      () => prisma.driver.count({ where: { deletedAt: null } }),
      () => prisma.driver.count({ where: { deletedAt: null, availability: { isOnline: true } } }),
      () => prisma.vehicle.count({ where: { deletedAt: null } }),
      () => prisma.vehicle.count({ where: { deletedAt: null, status: VehicleStatus.ACTIVE } }),
      () => prisma.vehicleType.count({ where: { deletedAt: null, status: Status.Published } }),
      () => prisma.booking.groupBy({ by: ['status'], where: liveBooking, _count: { _all: true } }),
      () => prisma.booking.count({ where: liveBooking }),
      () => prisma.booking.count({ where: { ...liveBooking, pickupAt: { gte: todayStart, lt: tomorrow } } }),
      () => prisma.payment.aggregate({ where: { status: PaymentStatus.PAID, booking: liveBooking }, _sum: { amount: true } }),
      () => prisma.payment.aggregate({ where: { status: { not: PaymentStatus.PAID }, booking: liveBooking }, _sum: { amount: true } }),
      () => prisma.payment.count({ where: { status: PaymentStatus.PAID, booking: liveBooking } }),
      () => prisma.payment.count({ where: { status: { not: PaymentStatus.PAID }, booking: liveBooking } }),
      () => prisma.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
    ])) as [
      number,
      number,
      number,
      { verificationStatus: VerificationStatus; _count: { _all: number } }[],
      number,
      number,
      number,
      number,
      number,
      { status: BookingStatus; _count: { _all: number } }[],
      number,
      number,
      { _sum: { amount: Prisma.Decimal | null } },
      { _sum: { amount: Prisma.Decimal | null } },
      number,
      number,
      { _avg: { rating: number | null }; _count: { _all: number } },
    ];

    const verificationCount = (status: VerificationStatus) =>
      driversByVerification.find((row) => row.verificationStatus === status)?._count._all ?? 0;
    const statusCount = (status: BookingStatus) => bookingsByStatus.find((row) => row.status === status)?._count._all ?? 0;

    return {
      customers: { total: customerTotal, active: customerActive, newThisMonth: customerNew },
      drivers: {
        total: driverTotal,
        verified: verificationCount(VerificationStatus.APPROVED),
        pending: verificationCount(VerificationStatus.PENDING),
        rejected: verificationCount(VerificationStatus.REJECTED),
        online: driversOnline,
      },
      fleet: { vehicles: vehicleTotal, activeVehicles: vehicleActive, vehicleTypes },
      bookings: {
        total: bookingTotal,
        active: OPEN_STATUSES.reduce((sum, status) => sum + statusCount(status), 0),
        completed: statusCount(BookingStatus.COMPLETED),
        cancelled: statusCount(BookingStatus.CANCELLED) + statusCount(BookingStatus.NO_SHOW),
        today: bookingsToday,
      },
      payments: {
        collected: toNumber(paymentsCollected._sum.amount),
        outstanding: toNumber(paymentsOutstanding._sum.amount),
        paidCount,
        unpaidCount,
      },
      reviews: {
        total: reviewAggregate._count._all,
        averageRating: reviewAggregate._avg.rating == null ? null : Math.round(reviewAggregate._avg.rating * 100) / 100,
      },
      activity: await this.getActivity(ACTIVITY_DAYS),
    };
  }

  /**
   * Bookings per day for the chart.
   *
   * Three narrow queries and a merge in memory rather than one grouped query: the three
   * series key off different columns - `createdAt`, `completedAt`, `cancelledAt` - so
   * grouping cannot produce them together. Every day in the window is emitted even when it
   * is empty, so the chart has no gaps.
   */
  async getActivity(days: number): Promise<BookingActivityPointDto[]> {
    const from = startOfDay(new Date());
    from.setDate(from.getDate() - (days - 1));

    const [created, completed, cancelled] = await Promise.all([
      prisma.booking.findMany({ where: { deletedAt: null, createdAt: { gte: from } }, select: { createdAt: true } }),
      prisma.booking.findMany({ where: { deletedAt: null, completedAt: { gte: from } }, select: { completedAt: true } }),
      prisma.booking.findMany({ where: { deletedAt: null, cancelledAt: { gte: from } }, select: { cancelledAt: true } }),
    ]);

    const points = new Map<string, BookingActivityPointDto>();
    for (let offset = 0; offset < days; offset += 1) {
      const day = new Date(from);
      day.setDate(day.getDate() + offset);
      const key = isoDate(day);
      points.set(key, { date: key, created: 0, completed: 0, cancelled: 0 });
    }

    const tally = (dates: (Date | null)[], field: 'created' | 'completed' | 'cancelled') => {
      for (const date of dates) {
        if (!date) continue;
        const point = points.get(isoDate(date));
        if (point) point[field] += 1;
      }
    };

    tally(created.map((row) => row.createdAt), 'created');
    tally(completed.map((row) => row.completedAt), 'completed');
    tally(cancelled.map((row) => row.cancelledAt), 'cancelled');

    return [...points.values()];
  }

  async getAdminReport(filters?: ReportFilterParams): Promise<AdminReportDto> {
    const to = filters?.to ? new Date(filters.to) : new Date();
    const from = filters?.from
      ? new Date(filters.from)
      : (() => {
          const start = startOfDay(to);
          start.setDate(start.getDate() - DEFAULT_REPORT_DAYS);
          return start;
        })();

    const where: Prisma.BookingWhereInput = {
      deletedAt: null,
      createdAt: { gte: from, lte: to },
      ...(filters?.driverId != null && { driverId: filters.driverId }),
      ...(filters?.vehicleTypeId != null && { vehicleTypeId: filters.vehicleTypeId }),
    };

    const completedWhere: Prisma.BookingWhereInput = { ...where, status: BookingStatus.COMPLETED };

    const [byStatus, total, billed, collected, outstanding] = await Promise.all([
      prisma.booking.groupBy({ by: ['status'], where, _count: { _all: true } }),
      prisma.booking.count({ where }),
      prisma.booking.aggregate({ where: completedWhere, _sum: { totalFare: true }, _count: { _all: true } }),
      prisma.payment.aggregate({ where: { status: PaymentStatus.PAID, booking: where }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { status: { not: PaymentStatus.PAID }, booking: completedWhere }, _sum: { amount: true } }),
    ]);

    const statusCount = (status: BookingStatus) => byStatus.find((row) => row.status === status)?._count._all ?? 0;
    const completedCount = statusCount(BookingStatus.COMPLETED);
    const billedTotal = toNumber(billed._sum.totalFare);

    return {
      range: { from, to },
      bookings: {
        total,
        completed: completedCount,
        cancelled: statusCount(BookingStatus.CANCELLED),
        noShow: statusCount(BookingStatus.NO_SHOW),
        completionRate: total === 0 ? 0 : Math.round((completedCount / total) * 1000) / 10,
      },
      revenue: {
        billed: billedTotal,
        collected: toNumber(collected._sum.amount),
        outstanding: toNumber(outstanding._sum.amount),
        averageFare: completedCount === 0 ? 0 : Math.round((billedTotal / completedCount) * 100) / 100,
      },
      topDrivers: await this.getDriverPerformance(where),
      byVehicleType: await this.getVehicleTypePerformance(where),
    };
  }

  /** The ten busiest drivers in the window, by completed trips. */
  private async getDriverPerformance(where: Prisma.BookingWhereInput): Promise<DriverPerformanceDto[]> {
    const grouped = await prisma.booking.groupBy({
      by: ['driverId'],
      where: { ...where, driverId: { not: null } },
      _count: { _all: true },
    });

    const driverIds = grouped.map((row) => row.driverId).filter((id): id is number => id != null);
    if (driverIds.length === 0) return [];

    const [drivers, completed, cancelled, revenue] = await Promise.all([
      prisma.driver.findMany({ where: { id: { in: driverIds } }, select: { id: true, name: true, rating: true, ratingCount: true } }),
      prisma.booking.groupBy({ by: ['driverId'], where: { ...where, status: BookingStatus.COMPLETED }, _count: { _all: true } }),
      prisma.booking.groupBy({
        by: ['driverId'],
        where: { ...where, status: { in: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW] } },
        _count: { _all: true },
      }),
      prisma.booking.groupBy({ by: ['driverId'], where: { ...where, status: BookingStatus.COMPLETED }, _sum: { totalFare: true } }),
    ]);

    const rows: DriverPerformanceDto[] = drivers.map((driver) => ({
      driverId: driver.id,
      driverName: driver.name,
      completedTrips: completed.find((row) => row.driverId === driver.id)?._count._all ?? 0,
      cancelledTrips: cancelled.find((row) => row.driverId === driver.id)?._count._all ?? 0,
      revenue: toNumber(revenue.find((row) => row.driverId === driver.id)?._sum.totalFare),
      averageRating: driver.rating == null ? null : toNumber(driver.rating),
      reviewCount: driver.ratingCount,
    }));

    return rows.sort((a, b) => b.completedTrips - a.completedTrips || b.revenue - a.revenue).slice(0, 10);
  }

  private async getVehicleTypePerformance(where: Prisma.BookingWhereInput): Promise<VehicleTypePerformanceDto[]> {
    const [grouped, completed, types] = await Promise.all([
      prisma.booking.groupBy({ by: ['vehicleTypeId'], where, _count: { _all: true } }),
      prisma.booking.groupBy({ by: ['vehicleTypeId'], where: { ...where, status: BookingStatus.COMPLETED }, _count: { _all: true }, _sum: { totalFare: true } }),
      prisma.vehicleType.findMany({ where: { deletedAt: null }, select: { id: true, name: true } }),
    ]);

    return grouped
      .map((row) => {
        const done = completed.find((item) => item.vehicleTypeId === row.vehicleTypeId);
        return {
          vehicleTypeId: row.vehicleTypeId,
          name: types.find((type) => type.id === row.vehicleTypeId)?.name ?? 'Unknown',
          bookings: row._count._all,
          completed: done?._count._all ?? 0,
          revenue: toNumber(done?._sum.totalFare),
        };
      })
      .sort((a, b) => b.bookings - a.bookings);
  }

  async getCustomerDashboard(customerId: string): Promise<CustomerDashboardDto> {
    const where: Prisma.BookingWhereInput = { customerId, deletedAt: null };

    const [byStatus, total, spent, outstanding, active] = await Promise.all([
      prisma.booking.groupBy({ by: ['status'], where, _count: { _all: true } }),
      prisma.booking.count({ where }),
      prisma.payment.aggregate({ where: { status: PaymentStatus.PAID, booking: where }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { status: { not: PaymentStatus.PAID }, booking: { ...where, status: BookingStatus.COMPLETED } }, _sum: { amount: true } }),
      prisma.booking.findFirst({ where: { ...where, status: { in: OPEN_STATUSES } }, orderBy: [{ pickupAt: 'asc' }], select: { id: true } }),
    ]);

    const statusCount = (status: BookingStatus) => byStatus.find((row) => row.status === status)?._count._all ?? 0;

    return {
      totalRides: total,
      completedRides: statusCount(BookingStatus.COMPLETED),
      cancelledRides: statusCount(BookingStatus.CANCELLED) + statusCount(BookingStatus.NO_SHOW),
      totalSpent: toNumber(spent._sum.amount),
      outstanding: toNumber(outstanding._sum.amount),
      activeBookingId: active?.id ?? null,
    };
  }
}
