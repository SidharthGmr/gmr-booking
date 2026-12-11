import {
  ACTIVE_BOOKING_STATUSES,
  DriverAvailabilityDto,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  ListResponseDto,
} from "@cms/types";
import { BookingStatus, DriverStatus, Prisma, VerificationStatus } from "@prisma/client";
import prisma from "../config/prisma";
import { toNullableNumber } from "../utils/decimal.util";
import { IDriverRepository } from "./interfaces/idriver.repository";

const SORTABLE_COLUMNS = new Set([
  'name',
  'phone',
  'status',
  'verificationStatus',
  'rating',
  'totalTrips',
  'licenseExpiry',
  'joinedAt',
  'createdAt',
  'updatedAt',
  'id',
]);

/** How far ahead "expiring soon" looks, for the licence-expiry filter. */
const EXPIRY_WINDOW_DAYS = 30;

const listSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  licenseNumber: true,
  licenseExpiry: true,
  photoUrl: true,
  city: true,
  status: true,
  verificationStatus: true,
  rating: true,
  ratingCount: true,
  totalTrips: true,
  createdAt: true,
  updatedAt: true,
  availability: { select: { driverId: true, isOnline: true, isAvailable: true, lastUpdatedAt: true } },
} satisfies Prisma.DriverSelect;

export const driverSelect = {
  ...listSelect,
  userId: true,
  verificationNotes: true,
  verifiedAt: true,
  dateOfBirth: true,
  address: true,
  state: true,
  pincode: true,
  joinedAt: true,
  notes: true,
} satisfies Prisma.DriverSelect;

type DriverRow = Prisma.DriverGetPayload<{ select: typeof driverSelect }>;
type DriverListRow = Prisma.DriverGetPayload<{ select: typeof listSelect }>;

export const toDriverDto = (row: DriverRow): DriverDto => ({
  ...row,
  rating: toNullableNumber(row.rating),
  availability: row.availability ?? null,
});

/**
 * The list row flattens availability into two booleans. A driver with no availability row
 * yet - one added by the back office and never signed in - reads as offline, which is what
 * they are.
 */
const toListItem = (row: DriverListRow): DriverListItemDto => {
  const { availability, ...rest } = row;
  return {
    ...rest,
    rating: toNullableNumber(rest.rating),
    isOnline: availability?.isOnline ?? false,
    isAvailable: availability?.isAvailable ?? false,
  };
};

export class DriverRepository implements IDriverRepository {
  private buildWhere(filters?: DriverFilterParams): Prisma.DriverWhereInput {
    const where: Prisma.DriverWhereInput = {};

    if (filters?.includeDeleted !== true) where.deletedAt = null;
    if (!filters) return where;

    if (filters.status) where.status = filters.status as DriverStatus;
    if (filters.verificationStatus) where.verificationStatus = filters.verificationStatus as VerificationStatus;
    if (filters.city) where.city = { equals: filters.city, mode: 'insensitive' };
    if (filters.onlineOnly) where.availability = { isOnline: true };

    if (filters.licenceExpiringSoon) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() + EXPIRY_WINDOW_DAYS);
      where.licenseExpiry = { not: null, lte: cutoff };
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      where.OR = [{ name: match }, { phone: match }, { email: match }, { licenseNumber: match }, { city: match }];
    }

    if (filters.startDate != null || filters.endDate != null) {
      where.createdAt = {
        ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    return where;
  }

  private buildOrderBy(filters?: DriverFilterParams): Prisma.DriverOrderByWithRelationInput[] {
    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return [{ [column]: direction }, { id: 'desc' }];
  }

  async findAll(filters?: DriverFilterParams): Promise<ListResponseDto<DriverListItemDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.driver.findMany({
        where,
        orderBy: this.buildOrderBy(filters),
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.driver.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toListItem) };
  }

  async findById(id: number, includeDeleted = false): Promise<DriverDto | null> {
    const row = await prisma.driver.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: driverSelect,
    });
    return row ? toDriverDto(row) : null;
  }

  async findByUserId(userId: string): Promise<DriverDto | null> {
    const row = await prisma.driver.findFirst({ where: { userId, deletedAt: null }, select: driverSelect });
    return row ? toDriverDto(row) : null;
  }

  /**
   * Reads the availability row, creating it on first touch.
   *
   * Lazily rather than on driver creation: a record added by the back office long before
   * this feature existed has none, and every caller would otherwise have to cope with null.
   */
  async getAvailability(driverId: number): Promise<DriverAvailabilityDto> {
    const row = await prisma.driverAvailability.upsert({
      where: { driverId },
      create: { driverId },
      update: {},
      select: { driverId: true, isOnline: true, isAvailable: true, lastUpdatedAt: true },
    });
    return row;
  }

  async setAvailability(driverId: number, patch: { isOnline?: boolean; isAvailable?: boolean }): Promise<DriverAvailabilityDto> {
    const row = await prisma.driverAvailability.upsert({
      where: { driverId },
      create: { driverId, ...patch },
      update: patch,
      select: { driverId: true, isOnline: true, isAvailable: true, lastUpdatedAt: true },
    });
    return row;
  }

  async findOptions(): Promise<DriverOptionDto[]> {
    return prisma.driver.findMany({
      where: { deletedAt: null, status: { not: DriverStatus.SUSPENDED } },
      orderBy: [{ name: 'asc' }],
      select: { id: true, name: true, phone: true, status: true },
    });
  }

  // Soft-deleted drivers keep their phone and licence, both of which are unique columns, so
  // they have to count here or restoring one would break the index.
  async phoneExists(phone: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.driver.findFirst({
      where: { phone, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async licenseExists(licenseNumber: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.driver.findFirst({
      where: { licenseNumber, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async delete(id: number, userId: string): Promise<DriverDto> {
    const row = await prisma.driver.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: driverSelect,
    });
    return toDriverDto(row);
  }

  /**
   * The signed-in user ids worth telling about a new open ride request: approved drivers,
   * currently AVAILABLE, whose active cab is of the booked class - the same bar
   * `acceptRide` holds them to, so nobody is notified about a ride they cannot take.
   */
  async findNotifiableUserIds(vehicleTypeId: number): Promise<string[]> {
    const rows = await prisma.driver.findMany({
      where: {
        deletedAt: null,
        userId: { not: null },
        verificationStatus: VerificationStatus.APPROVED,
        status: DriverStatus.AVAILABLE,
        vehicles: { some: { vehicleTypeId, isActiveForDriver: true, status: 'ACTIVE' } },
      },
      select: { userId: true },
    });
    return rows.map((row) => row.userId).filter((userId): userId is string => !!userId);
  }

  async countActiveBookings(id: number): Promise<number> {
    return prisma.booking.count({
      where: { driverId: id, deletedAt: null, status: { in: ACTIVE_BOOKING_STATUSES as BookingStatus[] } },
    });
  }

  /**
   * Recomputes a driver's standing from their reviews and writes it back.
   *
   * Stored rather than averaged on read because every driver list and every ride card shows
   * it; recomputed in full rather than nudged because a running average drifts and cannot
   * survive a deleted review.
   */
  async recalculateRating(driverId: number, client: Prisma.TransactionClient | typeof prisma = prisma): Promise<void> {
    const aggregate = await client.review.aggregate({ where: { driverId }, _avg: { rating: true }, _count: { _all: true } });
    await client.driver.update({
      where: { id: driverId },
      data: {
        rating: aggregate._avg.rating == null ? null : new Prisma.Decimal(aggregate._avg.rating.toFixed(2)),
        ratingCount: aggregate._count._all,
      },
    });
  }
}
