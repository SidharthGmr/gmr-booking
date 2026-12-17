import { AxiosResponse } from 'axios';
import {
  CreatePostModel,
  CustomResponse as Response,
  ListResponseDto,
  PostDto,
  PostFilterParams,
  PostListItemDto,
  PostSitemapEntryDto,
  PublicPostDto,
  UpdatePostModel,
} from '@cms/types';

export default interface IPostService {
  create(model: CreatePostModel): Promise<AxiosResponse<Response<PostDto>>>;
  getAll(params?: PostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PostListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<PostDto>>>;
  update(id: number | string, model: UpdatePostModel): Promise<AxiosResponse<Response<PostDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<PostDto>>>;

  /** Public blog index - published rows only, no token needed. */
  getAllPublic(params?: PostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PostListItemDto>>>>;
  getPublicBySlug(slug: string): Promise<AxiosResponse<Response<PublicPostDto>>>;
  getSitemapEntries(): Promise<AxiosResponse<Response<PostSitemapEntryDto[]>>>;
}
