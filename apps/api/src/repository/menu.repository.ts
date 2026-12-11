import {
  ListResponseDto,
  MenuDto,
  MenuFilterParams,
  MenuItemDto,
  MenuItemTarget,
  MenuListItemDto,
  MenuLocation,
  PublicMenuDto,
  PublicMenuItemDto,
  Status,
} from '@cms/types';
import { MenuLocation as PrismaMenuLocation, Prisma, Status as PrismaStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { IMenuRepository } from './interfaces/imenu.repository';

// Sorting is client-driven, so only real columns are honoured - anything else falls
// back to the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['name', 'slug', 'location', 'status', 'displayOrder', 'createdAt', 'updatedAt', 'id']);

/**
 * Items are fetched flat and nested in memory rather than with nested `include`s: Prisma
 * would need one `include` level per depth, which caps the tree at whatever was hard-coded.
 * `cmsPage.slug` comes along so `href` can be resolved without a second query.
 */
const itemSelect = {
  id: true,
  menuId: true,
  parentId: true,
  label: true,
  url: true,
  cmsPageId: true,
  target: true,
  icon: true,
  displayOrder: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  cmsPage: { select: { slug: true } },
} satisfies Prisma.MenuItemSelect;

type ItemRow = Prisma.MenuItemGetPayload<{ select: typeof itemSelect }>;

/** A CMS page link beats a free-text url, so renaming a page cannot leave a dead menu entry. */
const hrefOf = (row: ItemRow): string => (row.cmsPage?.slug ? `/${row.cmsPage.slug}` : (row.url ?? '#'));

const toItemDto = (row: ItemRow, children: MenuItemDto[]): MenuItemDto => ({
  id: row.id,
  menuId: row.menuId,
  parentId: row.parentId,
  label: row.label,
  url: row.url,
  cmsPageId: row.cmsPageId,
  cmsPageSlug: row.cmsPage?.slug ?? null,
  href: hrefOf(row),
  target: row.target as MenuItemTarget,
  icon: row.icon,
  displayOrder: row.displayOrder,
  status: row.status as Status,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  children,
});

/**
 * Flat rows -> a tree, in one pass.
 *
 * An item whose parent is missing from `rows` (filtered out by status, or orphaned) is
 * promoted to the top level rather than dropped, so a half-published menu still renders
 * every link the author can see.
 */
function buildTree(rows: ItemRow[]): MenuItemDto[] {
  const byParent = new Map<number | null, ItemRow[]>();
  const ids = new Set(rows.map((row) => row.id));

  for (const row of rows) {
    const key = row.parentId !== null && ids.has(row.parentId) ? row.parentId : null;
    const bucket = byParent.get(key);
    if (bucket) bucket.push(row);
    else byParent.set(key, [row]);
  }

  const build = (parentId: number | null): MenuItemDto[] =>
    (byParent.get(parentId) ?? [])
      .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
      .map((row) => toItemDto(row, build(row.id)));

  return build(null);
}

const toPublicItem = (item: MenuItemDto): PublicMenuItemDto => ({
  label: item.label,
  href: item.href,
  target: item.target,
  icon: item.icon,
  children: item.children.map(toPublicItem),
});

export class MenuRepository implements IMenuRepository {
  async findAll(filters?: MenuFilterParams): Promise<ListResponseDto<MenuListItemDto>> {
    const where: Prisma.MenuWhereInput = {};
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;

    if (filters?.location) where.location = filters.location as PrismaMenuLocation;
    if (filters?.status) where.status = filters.status as PrismaStatus;
    if (filters?.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      where.OR = [{ name: match }, { slug: match }];
    }
    if (filters?.startDate != null || filters?.endDate != null) {
      where.createdAt = {
        ...(filters?.startDate != null && { gte: new Date(filters.startDate) }),
        ...(filters?.endDate != null && { lte: new Date(filters.endDate) }),
      };
    }

    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'displayOrder';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'desc' ? 'desc' : 'asc';
    const showAll = filters?.showAllRecords === true;

    const [rows, totalRecord] = await Promise.all([
      prisma.menu.findMany({
        where,
        orderBy: [{ [column]: direction }, { id: 'asc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        include: { _count: { select: { items: true } } },
      }),
      prisma.menu.count({ where }),
    ]);

    const data: MenuListItemDto[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      location: row.location as MenuLocation,
      description: row.description,
      status: row.status as Status,
      displayOrder: row.displayOrder,
      itemCount: row._count.items,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    return { totalRecord, data };
  }

  private async hydrate(menu: { id: number; name: string; slug: string; location: PrismaMenuLocation; description: string | null; status: PrismaStatus; displayOrder: number; createdAt: Date; updatedAt: Date | null }): Promise<MenuDto> {
    const rows = await prisma.menuItem.findMany({
      where: { menuId: menu.id },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      select: itemSelect,
    });

    return {
      id: menu.id,
      name: menu.name,
      slug: menu.slug,
      location: menu.location as MenuLocation,
      description: menu.description,
      status: menu.status as Status,
      displayOrder: menu.displayOrder,
      createdAt: menu.createdAt,
      updatedAt: menu.updatedAt,
      items: buildTree(rows),
    };
  }

  async findById(id: number): Promise<MenuDto | null> {
    const menu = await prisma.menu.findUnique({ where: { id } });
    return menu ? this.hydrate(menu) : null;
  }

  async findBySlug(slug: string): Promise<MenuDto | null> {
    const menu = await prisma.menu.findUnique({ where: { slug } });
    return menu ? this.hydrate(menu) : null;
  }

  // Status is filtered in the query, not after nesting, so an unpublished link never reaches
  // the public renderer even as a child of a published parent.
  async findPublicByLocation(location: MenuLocation): Promise<PublicMenuDto[]> {
    const menus = await prisma.menu.findMany({
      where: { location: location as PrismaMenuLocation, status: PrismaStatus.Published },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      select: {
        name: true,
        slug: true,
        location: true,
        items: {
          where: { status: PrismaStatus.Published },
          orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
          select: itemSelect,
        },
      },
    });

    return menus.map((menu) => ({
      name: menu.name,
      slug: menu.slug,
      location: menu.location as MenuLocation,
      items: buildTree(menu.items).map(toPublicItem),
    }));
  }

  async slugExists(slug: string, exceptId?: number): Promise<boolean> {
    const row = await prisma.menu.findFirst({
      where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
      select: { id: true },
    });
    return !!row;
  }

  async create(data: Prisma.MenuUncheckedCreateInput): Promise<MenuDto> {
    const menu = await prisma.menu.create({ data });
    return this.hydrate(menu);
  }

  async update(id: number, data: Prisma.MenuUncheckedUpdateInput): Promise<MenuDto> {
    const menu = await prisma.menu.update({ where: { id }, data });
    return this.hydrate(menu);
  }

  // The schema cascades MenuItem on delete, so the tree goes with the menu.
  async delete(id: number): Promise<MenuDto> {
    const existing = await this.findById(id);
    await prisma.menu.delete({ where: { id } });
    return existing as MenuDto;
  }

  async findItemById(itemId: number): Promise<MenuItemDto | null> {
    const row = await prisma.menuItem.findUnique({ where: { id: itemId }, select: itemSelect });
    return row ? toItemDto(row, []) : null;
  }

  async createItem(data: Prisma.MenuItemUncheckedCreateInput): Promise<MenuItemDto> {
    const row = await prisma.menuItem.create({ data, select: itemSelect });
    return toItemDto(row, []);
  }

  async updateItem(itemId: number, data: Prisma.MenuItemUncheckedUpdateInput): Promise<MenuItemDto> {
    const row = await prisma.menuItem.update({ where: { id: itemId }, data, select: itemSelect });
    return toItemDto(row, []);
  }

  async deleteItem(itemId: number): Promise<MenuItemDto> {
    const row = await prisma.menuItem.delete({ where: { id: itemId }, select: itemSelect });
    return toItemDto(row, []);
  }

  async maxItemOrder(menuId: number, parentId: number | null): Promise<number> {
    const row = await prisma.menuItem.aggregate({
      where: { menuId, parentId },
      _max: { displayOrder: true },
    });
    return row._max.displayOrder ?? -1;
  }
}
