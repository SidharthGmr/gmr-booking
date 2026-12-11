import {
  CreatePostModel,
  ListResponseDto,
  PageStatusEnum,
  PostDto,
  PostFilterParams,
  PostListItemDto,
  PostSitemapEntryDto,
  PublicPostDto,
  UpdatePostModel,
} from "@cms/types";
import { PageStatus, Prisma } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { postSelect } from "../repository/post.repository";
import { slugify, uniqueSlug } from "../utils/slug.util";
import { IPostService } from "./interfaces/Ipost.service";
import { INotificationService } from "./interfaces/Inotification.service";

/** `Json?` needs an explicit sentinel to be written back to SQL NULL; a bare `null` is a type error. */
function schemaMarkupInput(value: CreatePostModel['schemaMarkup']): { schemaMarkup?: Prisma.InputJsonValue | typeof Prisma.DbNull } {
  if (value === undefined) return {};
  return { schemaMarkup: value === null ? Prisma.DbNull : (value as unknown as Prisma.InputJsonValue) };
}

const toSchemaMarkup = (value: Prisma.JsonValue | null | undefined): unknown[] | null => (Array.isArray(value) ? (value as unknown[]) : null);

@injectable()
export class PostService implements IPostService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
  ) { }

  async create(model: CreatePostModel, actorUserId: string): Promise<PostDto> {
    const slug = await this.resolveSlug(model.slug ?? null, model.title);
    const status = model.status ?? PageStatusEnum.Draft;
    const categoryIds = await this.assertCategoriesExist(model.categoryIds);

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.post.create({
        data: {
          title: model.title,
          slug,
          excerpt: model.excerpt ?? null,
          content: model.content ?? '',
          featuredImage: model.featuredImage ?? null,
          status: status as PageStatus,
          isFeatured: model.isFeatured ?? false,
          // A post that is born Published is live now; anything else has no publish date yet.
          publishedAt: status === PageStatusEnum.Published ? new Date() : null,
          readingMinutes: model.readingMinutes ?? null,
          ...(model.tags !== undefined && { tags: model.tags }),
          metaTitle: model.metaTitle ?? null,
          metaDescription: model.metaDescription ?? null,
          metaKeywords: model.metaKeywords ?? null,
          canonicalUrl: model.canonicalUrl ?? null,
          robots: model.robots ?? null,
          ogTitle: model.ogTitle ?? null,
          ogDescription: model.ogDescription ?? null,
          ogImageUrl: model.ogImageUrl ?? null,
          ...schemaMarkupInput(model.schemaMarkup),
          hideFromSearch: model.hideFromSearch ?? false,
          createdById: actorUserId,
          ...(categoryIds.length > 0 && { categories: { connect: categoryIds.map((id) => ({ id })) } }),
        },
        select: postSelect,
      });

      return { ...row, schemaMarkup: toSchemaMarkup(row.schemaMarkup) };
    });

    if (created.status === PageStatusEnum.Published) {
      void this.notificationService.notifyContentPublished({
        kind: 'post',
        id: created.id,
        title: created.title,
        slug: created.slug,
        actorUserId,
      });
    }

    return created;
  }

  async getAll(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>> {
    return this.unitOfWork.Post.findAll(filters);
  }

  async getById(id: number): Promise<PostDto> {
    const post = await this.unitOfWork.Post.findById(id);
    if (!post) throw new NotFoundError('Post not found');
    return post;
  }

  async update(id: number, model: UpdatePostModel, actorUserId: string): Promise<PostDto> {
    const existing = await this.unitOfWork.Post.findById(id);
    if (!existing) throw new NotFoundError('Post not found');

    // The title alone never moves the slug: a published URL has to stay stable unless the
    // author deliberately edits it.
    const slug = model.slug !== undefined && model.slug !== null && slugify(model.slug) !== existing.slug
      ? await this.resolveSlug(model.slug, model.title ?? existing.title, id)
      : undefined;

    const categoryIds = model.categoryIds !== undefined ? await this.assertCategoriesExist(model.categoryIds) : undefined;

    const nextStatus = (model.status ?? existing.status) as PageStatus;
    const becomingPublished = nextStatus === PageStatusEnum.Published && existing.status !== PageStatusEnum.Published;

    const updated = await this.unitOfWork.transaction(async (transactionClient) => {
      const row = await transactionClient.post.update({
        where: { id },
        // Every optional field is spread in only when present: `postFields` serves POST and
        // PUT alike, so an omitted key here would otherwise blank the column.
        data: {
          ...(model.title !== undefined && { title: model.title }),
          ...(slug !== undefined && { slug }),
          ...(model.excerpt !== undefined && { excerpt: model.excerpt }),
          ...(model.content !== undefined && { content: model.content }),
          ...(model.featuredImage !== undefined && { featuredImage: model.featuredImage }),
          ...(model.status !== undefined && { status: model.status as PageStatus }),
          ...(model.isFeatured !== undefined && { isFeatured: model.isFeatured }),
          // Stamped once, the first time it goes live; later edits keep the original date.
          ...(becomingPublished && existing.publishedAt == null && { publishedAt: new Date() }),
          ...(model.readingMinutes !== undefined && { readingMinutes: model.readingMinutes }),
          ...(model.tags !== undefined && { tags: model.tags }),
          ...(model.metaTitle !== undefined && { metaTitle: model.metaTitle }),
          ...(model.metaDescription !== undefined && { metaDescription: model.metaDescription }),
          ...(model.metaKeywords !== undefined && { metaKeywords: model.metaKeywords }),
          ...(model.canonicalUrl !== undefined && { canonicalUrl: model.canonicalUrl }),
          ...(model.robots !== undefined && { robots: model.robots }),
          ...(model.ogTitle !== undefined && { ogTitle: model.ogTitle }),
          ...(model.ogDescription !== undefined && { ogDescription: model.ogDescription }),
          ...(model.ogImageUrl !== undefined && { ogImageUrl: model.ogImageUrl }),
          ...schemaMarkupInput(model.schemaMarkup),
          ...(model.hideFromSearch !== undefined && { hideFromSearch: model.hideFromSearch }),
          updatedById: actorUserId,
          // `set` replaces the whole set, which is what sending `categoryIds` means.
          ...(categoryIds !== undefined && { categories: { set: categoryIds.map((categoryId) => ({ id: categoryId })) } }),
        },
        select: postSelect,
      });

      return { ...row, schemaMarkup: toSchemaMarkup(row.schemaMarkup) };
    });

    if (becomingPublished) {
      void this.notificationService.notifyContentPublished({
        kind: 'post',
        id: updated.id,
        title: updated.title,
        slug: updated.slug,
        actorUserId,
      });
    }

    return updated;
  }

  /** Soft delete, so an accidentally removed article can be brought back from the database. */
  async delete(id: number, actorUserId: string): Promise<PostDto> {
    const existing = await this.unitOfWork.Post.findById(id);
    if (!existing) throw new NotFoundError('Post not found');
    return this.unitOfWork.Post.delete(id, actorUserId);
  }

  async getPublicBySlug(slug: string): Promise<PublicPostDto> {
    const post = await this.unitOfWork.Post.findPublicBySlug(slug);
    // Deliberately the same 404 a missing post gets: an unpublished draft must not be
    // distinguishable from one that never existed.
    if (!post) throw new NotFoundError('Post not found');
    return post;
  }

  async getPublic(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>> {
    return this.unitOfWork.Post.findPublic(filters);
  }

  async getSitemapEntries(): Promise<PostSitemapEntryDto[]> {
    return this.unitOfWork.Post.getSitemapEntries();
  }

  /**
   * Slugs are unique, so a clash is resolved by suffixing rather than rejected: two posts
   * called "Year in review" is normal, and the author should not have to invent a URL.
   */
  private async resolveSlug(requested: string | null, title: string, exceptId?: number): Promise<string> {
    const base = slugify(requested || title);
    if (!base) throw new ClientError('Could not build a URL from this title - enter a slug manually');
    return uniqueSlug(base, (candidate) => this.unitOfWork.Post.slugExists(candidate, exceptId));
  }

  /** A bad category id would surface as an opaque FK error, so it is checked up front. */
  private async assertCategoriesExist(categoryIds?: number[]): Promise<number[]> {
    if (!categoryIds || categoryIds.length === 0) return [];

    const unique = [...new Set(categoryIds)];
    const found = await Promise.all(unique.map((id) => this.unitOfWork.Category.findById(id)));
    const missing = unique.filter((_, index) => !found[index]);

    if (missing.length > 0) {
      throw new ClientError(`Unknown categor${missing.length === 1 ? 'y' : 'ies'}: ${missing.join(', ')}`);
    }
    return unique;
  }
}
