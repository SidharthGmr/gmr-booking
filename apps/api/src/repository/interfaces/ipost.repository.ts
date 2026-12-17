import { ListResponseDto, PostDto, PostFilterParams, PostListItemDto, PostSitemapEntryDto, PublicPostDto } from "@cms/types";

export interface IPostRepository {
  findAll(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<PostDto | null>;
  /** Published, non-deleted rows only - this is what the public article page renders. */
  findPublicBySlug(slug: string): Promise<PublicPostDto | null>;
  findPublic(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>>;
  /** True when another row already owns this slug; `exceptId` skips the row being updated. */
  slugExists(slug: string, exceptId?: number): Promise<boolean>;
  delete(id: number, userId: string): Promise<PostDto>;
  getSitemapEntries(): Promise<PostSitemapEntryDto[]>;
}
