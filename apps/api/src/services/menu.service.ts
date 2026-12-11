import {
  CreateMenuItemModel,
  CreateMenuModel,
  ListResponseDto,
  MenuDto,
  MenuFilterParams,
  MenuItemDto,
  MenuListItemDto,
  MenuLocation,
  MenuLocationEnum,
  PublicMenuDto,
  ReorderMenuItemsModel,
  StatusEnum,
  UpdateMenuItemModel,
  UpdateMenuModel,
} from '@cms/types';
import { MenuLocation as PrismaMenuLocation, Status as PrismaStatus } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import ClientError from '../exceptions/client-error';
import NotFoundError from '../exceptions/not-found-error';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { slugify, uniqueSlug } from '../utils/slug.util';
import { IMenuService } from './interfaces/Imenu.service';

/** How deep the public renderers draw. Anything beyond this is refused at write time. */
const MAX_DEPTH = 2;

@injectable()
export class MenuService implements IMenuService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async create(model: CreateMenuModel, actorUserId?: string): Promise<MenuDto> {
    const slug = await this.resolveSlug(model.slug ?? null, model.name);

    return this.unitOfWork.Menu.create({
      name: model.name,
      slug,
      location: (model.location ?? MenuLocationEnum.Header) as PrismaMenuLocation,
      description: model.description ?? null,
      status: (model.status ?? StatusEnum.Draft) as PrismaStatus,
      displayOrder: model.displayOrder ?? 0,
      createdById: actorUserId ?? null,
    });
  }

  async getAll(filters?: MenuFilterParams): Promise<ListResponseDto<MenuListItemDto>> {
    return this.unitOfWork.Menu.findAll(filters);
  }

  async getById(id: number): Promise<MenuDto> {
    const menu = await this.unitOfWork.Menu.findById(id);
    if (!menu) throw new NotFoundError('Menu not found');
    return menu;
  }

  async update(id: number, model: UpdateMenuModel, actorUserId?: string): Promise<MenuDto> {
    const existing = await this.unitOfWork.Menu.findById(id);
    if (!existing) throw new NotFoundError('Menu not found');

    // The name alone never moves the slug: a menu is referenced by slug, so it only changes
    // when the author deliberately edits it.
    const slug =
      model.slug !== undefined && model.slug !== null && slugify(model.slug) !== existing.slug
        ? await this.resolveSlug(model.slug, model.name ?? existing.name, id)
        : undefined;

    return this.unitOfWork.Menu.update(id, {
      ...(model.name !== undefined && { name: model.name }),
      ...(slug !== undefined && { slug }),
      ...(model.location !== undefined && { location: model.location as PrismaMenuLocation }),
      ...(model.description !== undefined && { description: model.description }),
      ...(model.status !== undefined && { status: model.status as PrismaStatus }),
      ...(model.displayOrder !== undefined && { displayOrder: model.displayOrder }),
      updatedById: actorUserId ?? null,
    });
  }

  async delete(id: number): Promise<MenuDto> {
    const existing = await this.unitOfWork.Menu.findById(id);
    if (!existing) throw new NotFoundError('Menu not found');
    return this.unitOfWork.Menu.delete(id);
  }

  async addItem(menuId: number, model: CreateMenuItemModel): Promise<MenuItemDto> {
    const menu = await this.unitOfWork.Menu.findById(menuId);
    if (!menu) throw new NotFoundError('Menu not found');

    const parentId = model.parentId ?? null;
    if (parentId !== null) await this.assertParentUsable(menuId, parentId);
    if (model.cmsPageId != null) await this.assertPageExists(model.cmsPageId);

    // A new link lands at the end of its level rather than fighting for position 0.
    const displayOrder = model.displayOrder ?? (await this.unitOfWork.Menu.maxItemOrder(menuId, parentId)) + 1;

    return this.unitOfWork.Menu.createItem({
      menuId,
      parentId,
      label: model.label,
      url: model.cmsPageId != null ? null : (model.url ?? null),
      cmsPageId: model.cmsPageId ?? null,
      target: model.target ?? '_self',
      icon: model.icon ?? null,
      displayOrder,
      status: (model.status ?? StatusEnum.Published) as PrismaStatus,
    });
  }

  async updateItem(itemId: number, model: UpdateMenuItemModel): Promise<MenuItemDto> {
    const existing = await this.unitOfWork.Menu.findItemById(itemId);
    if (!existing) throw new NotFoundError('Menu item not found');

    if (model.parentId !== undefined && model.parentId !== null) {
      if (model.parentId === itemId) throw new ClientError('A menu item cannot be its own parent');
      await this.assertParentUsable(existing.menuId, model.parentId, itemId);
    }
    if (model.cmsPageId != null) await this.assertPageExists(model.cmsPageId);

    // The two link fields are mutually exclusive, so setting one clears the other - otherwise
    // a stale url would silently win back if the page link were later removed.
    const linkPatch =
      model.cmsPageId !== undefined
        ? model.cmsPageId === null
          ? { cmsPageId: null, ...(model.url !== undefined && { url: model.url }) }
          : { cmsPageId: model.cmsPageId, url: null }
        : model.url !== undefined
          ? { url: model.url, cmsPageId: null }
          : {};

    return this.unitOfWork.Menu.updateItem(itemId, {
      ...(model.label !== undefined && { label: model.label }),
      ...linkPatch,
      ...(model.parentId !== undefined && { parentId: model.parentId }),
      ...(model.target !== undefined && { target: model.target }),
      ...(model.icon !== undefined && { icon: model.icon }),
      ...(model.displayOrder !== undefined && { displayOrder: model.displayOrder }),
      ...(model.status !== undefined && { status: model.status as PrismaStatus }),
    });
  }

  async deleteItem(itemId: number): Promise<MenuItemDto> {
    const existing = await this.unitOfWork.Menu.findItemById(itemId);
    if (!existing) throw new NotFoundError('Menu item not found');
    // The schema cascades children, so removing a parent removes its submenu with it.
    return this.unitOfWork.Menu.deleteItem(itemId);
  }

  /**
   * A drag-and-drop reorder moves several rows at once; applying them one request at a time
   * would leave the menu in a half-moved state if the browser went away mid-way, so the whole
   * result is written in one transaction.
   */
  async reorderItems(menuId: number, model: ReorderMenuItemsModel): Promise<MenuDto> {
    const menu = await this.unitOfWork.Menu.findById(menuId);
    if (!menu) throw new NotFoundError('Menu not found');

    const owned = new Set<number>();
    const collect = (items: MenuItemDto[]) => {
      for (const item of items) {
        owned.add(item.id);
        collect(item.children);
      }
    };
    collect(menu.items);

    // Every row has to belong to this menu, or a reorder could drag an item out of a menu
    // the caller never named.
    const foreign = model.items.filter((row) => !owned.has(row.id));
    if (foreign.length > 0) {
      throw new ClientError(`These items do not belong to this menu: ${foreign.map((row) => row.id).join(', ')}`);
    }

    // Validate the proposed shape before writing any of it.
    const nextParent = new Map<number, number | null>();
    for (const row of model.items) nextParent.set(row.id, row.parentId ?? null);
    for (const row of model.items) {
      const parentId = nextParent.get(row.id) ?? null;
      if (parentId === null) continue;
      if (parentId === row.id) throw new ClientError('A menu item cannot be its own parent');
      if (!owned.has(parentId)) throw new ClientError(`Unknown parent item: ${parentId}`);
      if (this.depthOf(parentId, nextParent) + 1 >= MAX_DEPTH) {
        throw new ClientError('Menus support one level of submenu');
      }
    }

    await this.unitOfWork.transaction(async (transactionClient) => {
      for (const row of model.items) {
        await transactionClient.menuItem.update({
          where: { id: row.id },
          data: { parentId: row.parentId ?? null, displayOrder: row.displayOrder },
        });
      }
    });

    return this.getById(menuId);
  }

  async getPublicByLocation(location: MenuLocation): Promise<PublicMenuDto[]> {
    return this.unitOfWork.Menu.findPublicByLocation(location);
  }

  /** Depth of an item in a proposed layout; the visited set stops a cycle spinning forever. */
  private depthOf(itemId: number, parents: Map<number, number | null>): number {
    let depth = 0;
    const visited = new Set<number>([itemId]);
    let cursor = parents.get(itemId) ?? null;
    while (cursor !== null && !visited.has(cursor)) {
      visited.add(cursor);
      depth += 1;
      cursor = parents.get(cursor) ?? null;
    }
    return depth;
  }

  /** The parent must exist, sit in the same menu, and not already be a submenu item itself. */
  private async assertParentUsable(menuId: number, parentId: number, childId?: number): Promise<void> {
    const parent = await this.unitOfWork.Menu.findItemById(parentId);
    if (!parent) throw new ClientError('Parent menu item not found');
    if (parent.menuId !== menuId) throw new ClientError('Parent menu item belongs to another menu');
    if (childId !== undefined && parent.parentId === childId) throw new ClientError('That move would create a circular menu');
    if (parent.parentId !== null) throw new ClientError('Menus support one level of submenu');
  }

  private async assertPageExists(cmsPageId: number): Promise<void> {
    const page = await this.unitOfWork.CmsPage.findById(cmsPageId);
    if (!page) throw new ClientError('The page this link points at does not exist');
  }

  /**
   * Slugs are unique, so a clash is suffixed rather than rejected: two menus called "Company"
   * is normal, and the author should not have to invent a key.
   */
  private async resolveSlug(requested: string | null, name: string, exceptId?: number): Promise<string> {
    const base = slugify(requested || name);
    if (!base) throw new ClientError('Could not build a slug from this name - enter one manually');
    return uniqueSlug(base, (candidate) => this.unitOfWork.Menu.slugExists(candidate, exceptId));
  }
}
