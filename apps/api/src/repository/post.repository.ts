import { ListResponseDto, PostDto, PostFilterParams, PostListItemDto, PostSitemapEntryDto, PublicPostDto } from "@cms/types";
import { PageStatus, Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { IPostRepository } from "./interfaces/ipost.repository";

// Sorting is client-driven, so only real columns are honoured - anything else falls
// back to the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['title', 'slug', 'status', 'publishedAt', 'createdAt', 'updatedAt', 'id']);

const categorySelect = { id: true, name: true, slug: true } satisfies Prisma.categorySelect;

/** List rows deliberately omit `content`: a blog index would otherwise ship every article body. */
const listSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  featuredImage: true,
  status: true,
  isFeatured: true,
  publishedAt: true,
  readingMinutes: true,
  tags: true,
  createdAt: true,
  updatedAt: true,
  categories: { select: categorySelect },
} satisfies Prisma.PostSelect;

/** Full admin record. `deletedById` and the soft-delete stamp stay internal. */
export const postSelect = {
  ...listSelect,
  content: true,
  metaTitle: true,
  metaDescription: true,
  metaKeywords: true,
  canonicalUrl: true,
  robots: true,
  ogTitle: true,
  ogDescription: true,
  ogImageUrl: true,
  schemaMarkup: true,
  hideFromSearch: true,
  createdById: true,
  updatedById: true,
} satisfies Prisma.PostSelect;

const publicSelect = {
  title: true,
  slug: true,
  excerpt: true,
  content: true,
  featuredImage: true,
  publishedAt: true,
  readingMinutes: true,
  tags: true,
  metaTitle: true,
  metaDescription: true,
  metaKeywords: true,
  canonicalUrl: true,
  robots: true,
  ogTitle: true,
  ogDescription: true,
  ogImageUrl: true,
  schemaMarkup: true,
  categories: { select: categorySelect },
} satisfies Prisma.PostSelect;

/** `schemaMarkup` is `Json?`, which Prisma types as JsonValue; the DTO promises a list. */
const toSchemaMarkup = (value: Prisma.JsonValue | null | undefined): unknown[] | null => (Array.isArray(value) ? (value as unknown[]) : null);

export class PostRepository implements IPostRepository {
  private buildWhere(filters: PostFilterParams | undefined, publicOnly: boolean): Prisma.PostWhereInput {
    const where: Prisma.PostWhereInput = {};

    if (publicOnly) {
      where.status = PageStatus.Published;
      where.deletedAt = null;
    } else if (filters?.includeDeleted !== true) {
      where.deletedAt = null;
    }

    if (!filters) return where;

    if (!publicOnly && filters.status) {
      where.status = filters.status as PageStatus;
    }

    if (filters.categoryId != null) {
      where.categories = { some: { id: filters.categoryId } };
    }

    if (filters.tag) {
      where.tags = { has: filters.tag };
    }

    if (filters.isFeatured !== undefined) {
      where.isFeatured = filters.isFeatured;
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      where.AND = [{ OR: [{ title: match }, { slug: match }, { excerpt: match }] }];
    }

    if (filters.startDate != null || filters.endDate != null) {
      where.createdAt = {
        ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    return where;
  }

  private buildOrderBy(filters?: PostFilterParams): Prisma.PostOrderByWithRelationInput[] {
    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return [{ [column]: direction }, { id: 'desc' }];
  }

  async findAll(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>> {
    const where = this.buildWhere(filters, false);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const [data, totalRecord] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: this.buildOrderBy(filters),
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.post.count({ where }),
    ]);

    return { totalRecord, data };
  }

  // Published rows only, newest first by publish date - the public index must never be able
  // to reach a draft by passing `status` in the query.
  async findPublic(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>> {
    const where = this.buildWhere(filters, true);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;

    const [data, totalRecord] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: listSelect,
      }),
      prisma.post.count({ where }),
    ]);

    return { totalRecord, data };
  }

  // `findFirst`, not `findUnique`: the `deletedAt` predicate is not part of the `id` key,
  // so it cannot go in a unique where-clause.
  async findById(id: number, includeDeleted = false): Promise<PostDto | null> {
    const row = await prisma.post.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      select: postSelect,
    });
    return row ? { ...row, schemaMarkup: toSchemaMarkup(row.schemaMarkup) } : null;
  }

  async findPublicBySlug(slug: string): Promise<PublicPostDto | null> {
    const row = await prisma.post.findFirst({
      where: { slug, status: PageStatus.Published, deletedAt: null },
      select: publicSelect,
    });
    return row ? { ...row, schemaMarkup: toSchemaMarkup(row.schemaMarkup) } : null;
  }

  // Soft-deleted rows still hold their slug, so they count here: restoring one must not
  // collide with a post created in the meantime.
  async slugExists(slug: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.post.findFirst({
      where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async delete(id: number, userId: string): Promise<PostDto> {
    const row = await prisma.post.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
      select: postSelect,
    });
    return { ...row, schemaMarkup: toSchemaMarkup(row.schemaMarkup) };
  }

  async getSitemapEntries(): Promise<PostSitemapEntryDto[]> {
    return prisma.post.findMany({
      where: { status: PageStatus.Published, hideFromSearch: false, deletedAt: null },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      select: { slug: true, updatedAt: true },
    });
  }
}
