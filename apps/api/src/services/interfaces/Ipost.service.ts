import { CreatePostModel, ListResponseDto, PostDto, PostFilterParams, PostListItemDto, PostSitemapEntryDto, PublicPostDto, UpdatePostModel } from "@cms/types";

export interface IPostService {
  create(model: CreatePostModel, actorUserId: string): Promise<PostDto>;
  getAll(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>>;
  getById(id: number): Promise<PostDto>;
  update(id: number, model: UpdatePostModel, actorUserId: string): Promise<PostDto>;
  delete(id: number, actorUserId: string): Promise<PostDto>;

  /** Public article page; throws NotFound for anything unpublished. */
  getPublicBySlug(slug: string): Promise<PublicPostDto>;
  getPublic(filters?: PostFilterParams): Promise<ListResponseDto<PostListItemDto>>;
  getSitemapEntries(): Promise<PostSitemapEntryDto[]>;
}
