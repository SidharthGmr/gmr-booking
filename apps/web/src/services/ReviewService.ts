import type {
  ApiResponse,
  CreateReviewDto,
  IRatingSummary,
  IReview,
  PaginatedData,
  ReviewListParams,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IHttpService from './interfaces/IHttpService';
import type IReviewService from './interfaces/IReviewService';

@injectable()
export default class ReviewService implements IReviewService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async create(dto: CreateReviewDto): Promise<IReview> {
    const { data } = await this.httpService.call().post<ApiResponse<IReview>>('/reviews', dto);
    return data.data;
  }

  async listMine(params: ReviewListParams): Promise<PaginatedData<IReview>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IReview>>>('/reviews/mine', { params: cleanParams(params) });
    return data.data;
  }

  async mySummary(): Promise<IRatingSummary> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IRatingSummary>>('/reviews/mine/summary');
    return data.data;
  }

  async listAll(params: ReviewListParams): Promise<PaginatedData<IReview>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IReview>>>('/reviews', { params: cleanParams(params) });
    return data.data;
  }
}
