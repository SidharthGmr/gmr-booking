import {
  CreateReviewDto,
  IRatingSummary,
  IReview,
  PaginatedData,
  ReviewListParams,
} from '@taxi/shared';

export interface IReviewService {
  create(customerId: string, dto: CreateReviewDto): Promise<IReview>;
  listForDriverUser(userId: string, params: ReviewListParams): Promise<PaginatedData<IReview>>;
  getSummaryForDriverUser(userId: string): Promise<IRatingSummary>;
  listAll(params: ReviewListParams): Promise<PaginatedData<IReview>>;
}
