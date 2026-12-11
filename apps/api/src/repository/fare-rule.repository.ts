import { CreateFareRuleModel, FareRuleDto, FareRuleFilterParams, ListResponseDto, UpdateFareRuleModel } from "@cms/types";
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { toNumber } from "../utils/decimal.util";
import { IFareRuleRepository } from "./interfaces/ifare-rule.repository";

const SORTABLE_COLUMNS = new Set(['name', 'baseFare', 'perKmRate', 'minimumFare', 'effectiveFrom', 'isActive', 'createdAt', 'updatedAt', 'id']);

export const fareRuleSelect = {
  id: true,
  name: true,
  vehicleTypeId: true,
  baseFare: true,
  baseKm: true,
  perKmRate: true,
  perMinuteRate: true,
  minimumFare: true,
  nightSurchargePercent: true,
  isActive: true,
  effectiveFrom: true,
  notes: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  vehicleType: { select: { name: true } },
} satisfies Prisma.FareRuleSelect;

type FareRuleRow = Prisma.FareRuleGetPayload<{ select: typeof fareRuleSelect }>;

export const toFareRuleDto = (row: FareRuleRow): FareRuleDto => {
  const { vehicleType, ...rest } = row;
  return {
    ...rest,
    vehicleTypeName: vehicleType?.name ?? null,
    baseFare: toNumber(rest.baseFare),
    baseKm: toNumber(rest.baseKm),
    perKmRate: toNumber(rest.perKmRate),
    perMinuteRate: toNumber(rest.perMinuteRate),
    minimumFare: toNumber(rest.minimumFare),
    nightSurchargePercent: toNumber(rest.nightSurchargePercent),
  };
};

/** The write shape, with every optional column defaulted so a create never leaves a hole. */
const toRow = (model: CreateFareRuleModel | UpdateFareRuleModel) => ({
  ...(model.name !== undefined && { name: model.name.trim() }),
  ...(model.vehicleTypeId !== undefined && { vehicleTypeId: model.vehicleTypeId ?? null }),
  ...(model.baseFare !== undefined && { baseFare: model.baseFare }),
  ...(model.baseKm !== undefined && { baseKm: model.baseKm }),
  ...(model.perKmRate !== undefined && { perKmRate: model.perKmRate }),
  ...(model.perMinuteRate !== undefined && { perMinuteRate: model.perMinuteRate }),
  ...(model.minimumFare !== undefined && { minimumFare: model.minimumFare }),
  ...(model.nightSurchargePercent !== undefined && { nightSurchargePercent: model.nightSurchargePercent }),
  ...(model.isActive !== undefined && { isActive: model.isActive }),
  ...(model.effectiveFrom !== undefined && { effectiveFrom: model.effectiveFrom ? new Date(model.effectiveFrom) : new Date() }),
  ...(model.notes !== undefined && { notes: model.notes ?? null }),
});

export class FareRuleRepository implements IFareRuleRepository {
  async findAll(filters?: FareRuleFilterParams): Promise<ListResponseDto<FareRuleDto>> {
    const where: Prisma.FareRuleWhereInput = {};
    if (filters?.vehicleTypeId != null) where.vehicleTypeId = filters.vehicleTypeId;
    if (filters?.isActive != null) where.isActive = filters.isActive;
    if (filters?.search) where.name = { contains: filters.search, mode: 'insensitive' };

    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'effectiveFrom';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [rows, totalRecord] = await Promise.all([
      prisma.fareRule.findMany({
        where,
        orderBy: [{ [column]: direction }, { id: 'desc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: fareRuleSelect,
      }),
      prisma.fareRule.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toFareRuleDto) };
  }

  async findById(id: number): Promise<FareRuleDto | null> {
    const row = await prisma.fareRule.findUnique({ where: { id }, select: fareRuleSelect });
    return row ? toFareRuleDto(row) : null;
  }

  /**
   * The rule that applies to a cab class right now.
   *
   * Resolution runs narrowest first: a live rule for that class, then a live global rule.
   * "Live" means active and already in effect, newest effective date winning, so a rate
   * change can be filed ahead of time and take over on its own date.
   *
   * Null means neither existed, and the caller falls back to the cab class's own columns.
   */
  async findApplicable(vehicleTypeId: number, at: Date): Promise<FareRuleDto | null> {
    const live = { isActive: true, effectiveFrom: { lte: at } };
    const order: Prisma.FareRuleOrderByWithRelationInput[] = [{ effectiveFrom: 'desc' }, { id: 'desc' }];

    const forType = await prisma.fareRule.findFirst({ where: { ...live, vehicleTypeId }, orderBy: order, select: fareRuleSelect });
    if (forType) return toFareRuleDto(forType);

    const global = await prisma.fareRule.findFirst({ where: { ...live, vehicleTypeId: null }, orderBy: order, select: fareRuleSelect });
    return global ? toFareRuleDto(global) : null;
  }

  async create(model: CreateFareRuleModel, userId: string): Promise<FareRuleDto> {
    const row = await prisma.fareRule.create({
      data: {
        name: model.name.trim(),
        vehicleTypeId: model.vehicleTypeId ?? null,
        baseFare: model.baseFare,
        baseKm: model.baseKm ?? 0,
        perKmRate: model.perKmRate,
        perMinuteRate: model.perMinuteRate ?? 0,
        minimumFare: model.minimumFare ?? 0,
        nightSurchargePercent: model.nightSurchargePercent ?? 0,
        isActive: model.isActive ?? true,
        effectiveFrom: model.effectiveFrom ? new Date(model.effectiveFrom) : new Date(),
        notes: model.notes ?? null,
        createdById: userId,
      },
      select: fareRuleSelect,
    });
    return toFareRuleDto(row);
  }

  async update(id: number, model: UpdateFareRuleModel): Promise<FareRuleDto> {
    const row = await prisma.fareRule.update({ where: { id }, data: toRow(model), select: fareRuleSelect });
    return toFareRuleDto(row);
  }

  async delete(id: number): Promise<FareRuleDto> {
    const row = await prisma.fareRule.delete({ where: { id }, select: fareRuleSelect });
    return toFareRuleDto(row);
  }

  /**
   * Retires every other rule covering the same scope.
   *
   * Two active rules for one cab class are not an error - resolution picks the newest - but
   * they make the admin screen a puzzle. Activating one deliberately stands the others down.
   */
  async deactivateSiblings(id: number, vehicleTypeId: number | null): Promise<number> {
    const result = await prisma.fareRule.updateMany({
      where: { id: { not: id }, vehicleTypeId, isActive: true },
      data: { isActive: false },
    });
    return result.count;
  }
}
