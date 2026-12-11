import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IPostService from './interfaces/IPostService';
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

@injectable()
export default class PostService implements IPostService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreatePostModel): Promise<AxiosResponse<Response<PostDto>>> {
    return this.httpService.call().post<PostDto, AxiosResponse<Response<PostDto>>>('/posts', model);
  }

  getAll(params?: PostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PostListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<PostListItemDto>, AxiosResponse<Response<ListResponseDto<PostListItemDto>>>>('/posts', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<PostDto>>> {
    return this.httpService.call().get<PostDto, AxiosResponse<Response<PostDto>>>(`/posts/${id}`);
  }

  update(id: number | string, model: UpdatePostModel): Promise<AxiosResponse<Response<PostDto>>> {
    return this.httpService.call().put<PostDto, AxiosResponse<Response<PostDto>>>(`/posts/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<PostDto>>> {
    return this.httpService.call().delete<PostDto, AxiosResponse<Response<PostDto>>>(`/posts/${id}`);
  }

  getAllPublic(params?: PostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<PostListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<PostListItemDto>, AxiosResponse<Response<ListResponseDto<PostListItemDto>>>>('/posts/public', { params });
  }

  getPublicBySlug(slug: string): Promise<AxiosResponse<Response<PublicPostDto>>> {
    return this.httpService.call().get<PublicPostDto, AxiosResponse<Response<PublicPostDto>>>(`/posts/public/${slug}`);
  }

  getSitemapEntries(): Promise<AxiosResponse<Response<PostSitemapEntryDto[]>>> {
    return this.httpService.call().get<PostSitemapEntryDto[], AxiosResponse<Response<PostSitemapEntryDto[]>>>('/posts/sitemap');
  }
}
