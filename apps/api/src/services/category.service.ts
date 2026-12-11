import { Prisma } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import NotFoundError from "../exceptions/not-found-error";
import ConflictError from "../exceptions/conflict-error";

import { categorySelect } from "../repository/category.repository";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { ICategoryService } from "./interfaces/Icategory.service";
import { CategoryFilterParams, CategoryModel, CategoryResponseDto, ListResponseDto, StatusEnum } from "@cms/types";
import { slugify } from "../utils/slug.util";

/**
 * `Json?` columns need an explicit sentinel to be set back to SQL NULL - a bare `null` is a
 * type error. Returns a spreadable object rather than a value because `exactOptionalPropertyTypes`
 * rejects an explicit `metadata: undefined`; omitting the key is what leaves the column untouched.
 */
function metadataInput(metadata: CategoryModel['metadata']): { metadata?: Prisma.InputJsonValue | typeof Prisma.DbNull } {
  if (metadata === undefined) return {};
  return { metadata: metadata === null ? Prisma.DbNull : (metadata as Prisma.InputJsonValue) };
}

@injectable()
export class CategoryService implements ICategoryService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork
  ) { }

  async create(data: CategoryModel, userId: string): Promise<CategoryResponseDto> {
    if (data.parentId != null) {
      await this.assertParentIsUsable(data.parentId);
    }

    return this.unitOfWork.transaction(async (transactionClient) => {
      return transactionClient.category.create({
        data: {
          name: data.name,
          slug: slugify(data.slug || data.name),
          description: data.description ?? null,
          parentId: data.parentId ?? null,
          status: data.status || StatusEnum.Draft,
          ...(data.images !== undefined && { images: data.images }),
          displayOrder: data.displayOrder ?? 0,
          ...metadataInput(data.metadata),
          createdById: userId,
        },
        // Without this the raw row, metadata included, went back to the client.
        select: categorySelect,
      });
    });
  }

  async getAll(filters?: CategoryFilterParams): Promise<ListResponseDto<CategoryResponseDto>> {
    // `sortDirection` arrives as a free-text query value, so normalise it here rather
    // than letting an unexpected string reach Prisma.
    const sortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    return this.unitOfWork.Category.findAll(filters, filters?.page, filters?.recordPerPage, filters?.sortBy ?? undefined, sortOrder);
  }

  async getById(id: number): Promise<CategoryResponseDto> {
    const category = await this.unitOfWork.Category.findById(id);
    if (!category) throw new NotFoundError("Category not found");
    return category;
  }

  async update(id: number, data: CategoryModel, userId: string): Promise<CategoryResponseDto> {
    const existing = await this.unitOfWork.Category.findById(id);
    if (!existing) throw new NotFoundError("Category not found");

    if (data.parentId != null) {
      await this.assertParentIsUsable(data.parentId, id);
    }

    return this.unitOfWork.transaction(async (transactionClient) => {
      return transactionClient.category.update({
        // `updatedAt` is `@updatedAt` and must not be set by hand. Every optional field is
        // spread in only when present: `categoryValidator` serves POST and PUT alike, so an
        // omitted key here would otherwise detach the parent, demote the status, or wipe the
        // description.
        where: { id },
        data: {
          name: data.name,
          ...(data.slug !== undefined && { slug: slugify(data.slug || data.name) }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.parentId !== undefined && { parentId: data.parentId }),
          ...(data.status !== undefined && { status: data.status }),
          ...(data.images !== undefined && { images: data.images }),
          displayOrder: data.displayOrder ?? existing.displayOrder,
          ...metadataInput(data.metadata),
          updatedById: userId,
        },
        select: categorySelect,
      });
    });
  }

  /**
   * Soft delete. Because this is an UPDATE, the schema's `onDelete: Restrict` never fires,
   * so the "still in use" checks have to be explicit - otherwise a category would vanish
   * from the list while its children and posts still pointed at it.
   */
  async delete(id: number, userId: string): Promise<CategoryResponseDto> {
    const existing = await this.unitOfWork.Category.findById(id);
    if (!existing) throw new NotFoundError("Category not found");

    const [childCount, postCount] = await Promise.all([
      this.unitOfWork.Category.countChildren(id),
      this.unitOfWork.Category.countPosts(id),
    ]);

    if (childCount > 0) {
      throw new ConflictError(`Cannot delete this category - it still has ${childCount} sub-categor${childCount === 1 ? 'y' : 'ies'}.`);
    }
    if (postCount > 0) {
      throw new ConflictError(`Cannot delete this category - ${postCount} post${postCount === 1 ? '' : 's'} still belong to it.`);
    }

    return this.unitOfWork.Category.delete(id, userId);
  }

  /**
   * Catches the two cases the parent FK cannot see on its own: self-parenting and longer
   * cycles, plus a parent id that does not resolve at all - turning an opaque database
   * error into a readable 400.
   */
  private async assertParentIsUsable(parentId: number, categoryId?: number): Promise<void> {
    if (categoryId !== undefined && parentId === categoryId) {
      throw new ClientError("A category cannot be its own parent");
    }

    const parent = await this.unitOfWork.Category.findById(parentId);
    if (!parent) throw new ClientError("Parent category not found");

    if (categoryId === undefined) return;

    // Walk up from the proposed parent. Reaching this category means the move would
    // close a loop. The visited set stops an already-corrupt chain from spinning forever.
    const visited = new Set<number>([parentId]);
    let cursor = parent.parentId;
    while (cursor !== null) {
      if (cursor === categoryId) throw new ClientError("That parent would create a circular category hierarchy");
      if (visited.has(cursor)) break;
      visited.add(cursor);

      const ancestor: CategoryResponseDto | null = await this.unitOfWork.Category.findById(cursor);
      if (!ancestor) break;
      cursor = ancestor.parentId;
    }
  }
}
