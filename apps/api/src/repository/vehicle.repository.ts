import { ACTIVE_BOOKING_STATUSES, ListResponseDto, VehicleDto, VehicleFilterParams, VehicleListItemDto, VehicleOptionDto } from "@cms/types";
import { BookingStatus, DriverStatus, FuelType, Prisma, VehicleStatus, VerificationStatus } from "@prisma/client";
import prisma from "../config/prisma";
import { IVehicleRepository } from "./interfaces/ivehicle.repository";

const SORTABLE_COLUMNS = new Set(['registrationNumber', 'make', 'model', 'status', 'seatingCapacity', 'insuranceExpiry', 'createdAt', 'updatedAt', 'id']);

const EXPIRY_WINDOW_DAYS = 30;

const vehicleTypeSummary = { id: true, name: true, slug: true } satisfies Prisma.VehicleTypeSelect;
const driverSummary = { id: true, name: true, phone: true } satisfies Prisma.DriverSelect;

const listSelect = {
  id: true,
  registrationNumber: true,
  make: true,
  model: true,
  color: true,
  seatingCapacity: true,
  fuelType: true,
  insuranceExpiry: true,
  fitnessExpiry: true,
  permitExpiry: true,
  status: true,
  isActiveForDriver: true,
  imageUrl: true,
  createdAt: true,
  updatedAt: true,
  vehicleType: { select: vehicleTypeSummary },
  driver: { select: driverSummary },
} satisfies Prisma.VehicleSelect;

export const vehicleSelect = {
  ...listSelect,
  vehicleTypeId: true,
  driverId: true,
  manufactureYear: true,
  pucExpiry: true,
  odometerKm: true,
  notes: true,
} satisfies Prisma.VehicleSelect;

export class VehicleRepository implements IVehicleRepository {
  private buildWhere(filters?: VehicleFilterParams): Prisma.VehicleWhereInput {
    const where: Prisma.VehicleWhereInput = {};

    if (filters?.includeDeleted !== true) where.deletedAt = null;
    if (!filters) return where;

    if (filters.status) where.status = filters.status as VehicleStatus;
    if (filters.vehicleTypeId != null) where.vehicleTypeId = filters.vehicleTypeId;
    if (filters.driverId != null) where.driverId = filters.driverId;
    if (filters.fuelType) where.fuelType = filters.fuelType as FuelType;

    // "Expiring soon" means any one of the four papers, so it is an OR across all of them.
    if (filters.documentsExpiringSoon) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() + EXPIRY_WINDOW_DAYS);
      const due = { not: null, lte: cutoff };
      where.OR = [{ insuranceExpiry: due }, { fitnessExpiry: due }, { permitExpiry: due }, { pucExpiry: due }];
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      const searchOr: Prisma.VehicleWhereInput[] = [
        { registrationNumber: match },
        { make: match },
        { model: match },
        { color: match },
        { driver: { name: match } },
      ];
      // `where.OR` may already hold the expiry clause; AND them so both narrow the result
      // instead of the search widening it back out.
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchOr }];
        delete where.OR;
      } else {
        where.OR = searchOr;
      }
    }

    if (filters.startDate != null || filters.endDate != null) {
      where.createdAt = {
        ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    return where;
  }

  private buildOrderBy(filters?: VehicleFilterParams): Prisma.VehicleOrderByWithRelationInput[] {
    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return [{ [column]: direction }, { id: 'desc' }];
  }

  async findAll(filters?: VehicleFilterParams): Promise<ListResponseDto<VehicleListItemDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [data, totalRecord] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        orderBy: this.buildOrderBy(filters),
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.vehicle.count({ where }),
    ]);

    return { totalRecord, data };
  }

  async findById(id: number, includeDeleted = false): Promise<VehicleDto | null> {
    return prisma.vehicle.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: vehicleSelect,
    });
  }

  // A cab in maintenance or retired must not be offered on the booking form at all.
  async findOptions(): Promise<VehicleOptionDto[]> {
    return prisma.vehicle.findMany({
      where: { deletedAt: null, status: VehicleStatus.ACTIVE },
      orderBy: [{ registrationNumber: 'asc' }],
      select: { id: true, registrationNumber: true, vehicleTypeId: true, status: true, driverId: true },
    });
  }

  async registrationExists(registrationNumber: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.vehicle.findFirst({
      where: { registrationNumber, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async delete(id: number, userId: string): Promise<VehicleDto> {
    return prisma.vehicle.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: vehicleSelect,
    });
  }

  async countActiveBookings(id: number): Promise<number> {
    return prisma.booking.count({
      where: { vehicleId: id, deletedAt: null, status: { in: ACTIVE_BOOKING_STATUSES as BookingStatus[] } },
    });
  }

  /**
   * Cabs of this class that could take a ride right now: active, with a verified driver who
   * is online and free.
   *
   * It is what the fare estimate greys an option out on. Deliberately not a hard gate on
   * booking: a rider may book a class ahead for tomorrow morning when nobody is on the road
   * tonight, and refusing that would be wrong.
   */
  async countBookable(vehicleTypeId: number): Promise<number> {
    return prisma.vehicle.count({
      where: {
        vehicleTypeId,
        deletedAt: null,
        status: VehicleStatus.ACTIVE,
        driver: {
          deletedAt: null,
          verificationStatus: VerificationStatus.APPROVED,
          status: { not: DriverStatus.SUSPENDED },
          availability: { isOnline: true, isAvailable: true },
        },
      },
    });
  }

  /** The cabs registered to one driver, newest first. The driver's own garage screen. */
  async findByDriver(driverId: number): Promise<VehicleDto[]> {
    return prisma.vehicle.findMany({
      where: { driverId, deletedAt: null },
      orderBy: [{ status: 'asc' }, { id: 'desc' }],
      select: vehicleSelect,
    });
  }

  /**
   * The cab a driver takes a ride in: the one they marked active, or - for a driver who has
   * never chosen - their oldest roadworthy cab, so the choice is stable between calls.
   */
  async findPrimaryForDriver(driverId: number): Promise<VehicleDto | null> {
    return prisma.vehicle.findFirst({
      where: { driverId, deletedAt: null, status: VehicleStatus.ACTIVE },
      orderBy: [{ isActiveForDriver: 'desc' }, { id: 'asc' }],
      select: vehicleSelect,
    });
  }

  /**
   * Makes one cab the driver's active vehicle.
   *
   * Clear-then-set inside one transaction: the invariant is "at most one active cab per
   * driver", and two separate writes would let a crash between them leave a driver with
   * none - or a concurrent pair leave them with two.
   */
  async setActiveForDriver(driverId: number, vehicleId: number): Promise<VehicleDto> {
    return prisma.$transaction(async (transactionClient) => {
      await transactionClient.vehicle.updateMany({
        where: { driverId, isActiveForDriver: true, NOT: { id: vehicleId } },
        data: { isActiveForDriver: false },
      });
      return transactionClient.vehicle.update({
        where: { id: vehicleId },
        data: { isActiveForDriver: true },
        select: vehicleSelect,
      });
    });
  }
}
