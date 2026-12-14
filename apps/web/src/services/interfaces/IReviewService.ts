import type {
  CreateReviewDto,
  IRatingSummary,
  IReview,
  PaginatedData,
  ReviewListParams,
} from '@taxi/shared';

export default interface IReviewService {
  create(dto: CreateReviewDto): Promise<IReview>;
  listMine(params: ReviewListParams): Promise<PaginatedData<IReview>>;
  mySummary(): Promise<IRatingSummary>;
  listAll(params: ReviewListParams): Promise<PaginatedData<IReview>>;
}
