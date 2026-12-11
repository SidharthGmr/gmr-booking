import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { ICategoryRepository } from './interfaces/icategory.repository';
import { CategoryFilterParams, CategoryResponseDto, ListResponseDto, StatusEnum } from '@cms/types';

// Sorting is client-driven, so only real columns are honoured - anything else falls
// back to the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['name', 'status', 'displayOrder', 'createdAt', 'updatedAt']);

// The response shape for every category read. A field marked `false` is withheld, so this
// has to be passed to every query in this file - a method that omits `select` returns the
// whole row instead, and tsc cannot see the difference.
// Exported because the service writes through `transactionClient`, and those writes must
// withhold the same fields.
export const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  images: true,
  parentId: true,
  status: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  createdById: true,
  updatedById: true,
  deletedById: true,
  metadata: false,
} satisfies Prisma.categorySelect;

export class CategoryRepository implements ICategoryRepository {
  async findAll(
    filters?: CategoryFilterParams,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<ListResponseDto<CategoryResponseDto>> {

    const where: Prisma.categoryWhereInput = {};

    if (filters) {
      page = filters.page ?? page;
      limit = filters.recordPerPage ?? limit;

      if (filters.includeDeleted !== true) {
        where.deletedAt = null;
      }

      if (filters.search) {
        where.OR = [{ name: { contains: filters.search, mode: 'insensitive' } }];
      }

      if (filters.status !== undefined) {
        where.status = filters.status as StatusEnum;
      }

      if (filters.parentId !== undefined) {
        where.parentId = filters.parentId;
      }

      if (filters.startDate != null || filters.endDate != null) {
        where.createdAt = {
          ...(filters.startDate != null && { gte: filters.startDate }),
          ...(filters.endDate != null && { lte: filters.endDate }),
        };
      }
    } else {
      where.deletedAt = null;
    }

    const showAll = filters?.showAllRecords === true;
    const skip = showAll ? undefined : (page - 1) * limit;
    const take = showAll ? undefined : limit;

    // `displayOrder` is NOT NULL with a 0 default now, so the old nulls-last workaround is
    // gone. Newest-first stays the default so a freshly added category lands on page one.
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = sortOrder === 'asc' ? 'asc' : 'desc';
    const orderBy: Prisma.categoryOrderByWithRelationInput[] = [{ [column]: direction }, { id: 'desc' }];

    const [data, total] = await Promise.all([
      prisma.category.findMany({
        where,
        orderBy,
        ...(skip !== undefined && { skip }),
        ...(take !== undefined && { take }),
        select: categorySelect,
      }),
      prisma.category.count({ where }),
    ]);

    return { totalRecord: total, data };
  }

  // `findFirst`, not `findUnique`: the `deletedAt` predicate is not part of the `id`
  // key, so it cannot go in a unique where-clause.
  async findById(id: number, includeDeleted = false): Promise<CategoryResponseDto | null> {
    return prisma.category.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: categorySelect,
    });
  }

  async delete(id: number, userId: string): Promise<CategoryResponseDto> {
    return prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: categorySelect,
    });
  }

  async countChildren(id: number): Promise<number> {
    return prisma.category.count({ where: { parentId: id, deletedAt: null } });
  }

  /** Posts still filed under this category; a category in use cannot be deleted. */
  async countPosts(id: number): Promise<number> {
    return prisma.post.count({ where: { categories: { some: { id } }, deletedAt: null } });
  }
}
