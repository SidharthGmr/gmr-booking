import { ListResponseDto, VehicleTypeDto, VehicleTypeFilterParams, VehicleTypeListItemDto } from "@cms/types";
import { Prisma, Status } from "@prisma/client";
import prisma from "../config/prisma";
import { toNumber } from "../utils/decimal.util";
import { IVehicleTypeRepository } from "./interfaces/ivehicle-type.repository";

// Sorting is client-driven, so only real columns are honoured - anything else falls back to
// the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['name', 'slug', 'baseFare', 'perKmRate', 'displayOrder', 'status', 'createdAt', 'updatedAt', 'id']);

const listSelect = {
  id: true,
  name: true,
  slug: true,
  imageUrl: true,
  passengerCapacity: true,
  luggageCapacity: true,
  baseFare: true,
  perKmRate: true,
  minimumFare: true,
  status: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { vehicles: true } },
} satisfies Prisma.VehicleTypeSelect;

export const vehicleTypeSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageUrl: true,
  passengerCapacity: true,
  luggageCapacity: true,
  baseFare: true,
  baseKm: true,
  perKmRate: true,
  perMinuteRate: true,
  minimumFare: true,
  waitingChargePerHour: true,
  nightSurchargePercent: true,
  cancellationFee: true,
  status: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.VehicleTypeSelect;

type VehicleTypeRow = Prisma.VehicleTypeGetPayload<{ select: typeof vehicleTypeSelect }>;
type VehicleTypeListRow = Prisma.VehicleTypeGetPayload<{ select: typeof listSelect }>;

/** Decimal columns become plain numbers here, once, so nothing downstream has to. */
export const toVehicleTypeDto = (row: VehicleTypeRow): VehicleTypeDto => ({
  ...row,
  baseFare: toNumber(row.baseFare),
  baseKm: toNumber(row.baseKm),
  perKmRate: toNumber(row.perKmRate),
  perMinuteRate: toNumber(row.perMinuteRate),
  minimumFare: toNumber(row.minimumFare),
  waitingChargePerHour: toNumber(row.waitingChargePerHour),
  nightSurchargePercent: toNumber(row.nightSurchargePercent),
  cancellationFee: toNumber(row.cancellationFee),
});

const toListItem = ({ _count, ...row }: VehicleTypeListRow): VehicleTypeListItemDto => ({
  ...row,
  baseFare: toNumber(row.baseFare),
  perKmRate: toNumber(row.perKmRate),
  minimumFare: toNumber(row.minimumFare),
  vehicleCount: _count.vehicles,
});

export class VehicleTypeRepository implements IVehicleTypeRepository {
  private buildWhere(filters?: VehicleTypeFilterParams): Prisma.VehicleTypeWhereInput {
    const where: Prisma.VehicleTypeWhereInput = {};

    if (filters?.includeDeleted !== true) where.deletedAt = null;
    if (!filters) return where;

    if (filters.status) where.status = filters.status as Status;

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      where.OR = [{ name: match }, { slug: match }, { description: match }];
    }

    if (filters.startDate != null || filters.endDate != null) {
      where.createdAt = {
        ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    return where;
  }

  // Cab classes are shown in a deliberate order on the booking form, so displayOrder leads
  // unless the caller asked for something else.
  private buildOrderBy(filters?: VehicleTypeFilterParams): Prisma.VehicleTypeOrderByWithRelationInput[] {
    const sortBy = filters?.sortBy ?? '';
    if (!SORTABLE_COLUMNS.has(sortBy)) return [{ displayOrder: 'asc' }, { name: 'asc' }];
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return [{ [sortBy]: direction }, { id: 'desc' }];
  }

  async findAll(filters?: VehicleTypeFilterParams): Promise<ListResponseDto<VehicleTypeListItemDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.vehicleType.findMany({
        where,
        orderBy: this.buildOrderBy(filters),
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.vehicleType.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toListItem) };
  }

  // `findFirst`, not `findUnique`: the `deletedAt` predicate is not part of the `id` key.
  async findById(id: number, includeDeleted = false): Promise<VehicleTypeDto | null> {
    const row = await prisma.vehicleType.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: vehicleTypeSelect,
    });
    return row ? toVehicleTypeDto(row) : null;
  }

  // Soft-deleted rows keep their slug, so they count: restoring one must not collide with a
  // class created in the meantime.
  async slugExists(slug: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.vehicleType.findFirst({
      where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async delete(id: number, userId: string): Promise<VehicleTypeDto> {
    const row = await prisma.vehicleType.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: vehicleTypeSelect,
    });
    return toVehicleTypeDto(row);
  }

  async countBookings(id: number): Promise<number> {
    return prisma.booking.count({ where: { vehicleTypeId: id } });
  }

  async countVehicles(id: number): Promise<number> {
    return prisma.vehicle.count({ where: { vehicleTypeId: id, deletedAt: null } });
  }
}
