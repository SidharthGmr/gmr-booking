import { DriverRatingSummaryDto, ListResponseDto, ReviewDto, ReviewFilterParams } from "@cms/types";

export interface IReviewRepository {
  findAll(filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>>;
  /** The review for one booking; null means the ride has not been rated. */
  findByBookingId(bookingId: number): Promise<ReviewDto | null>;
  /** A driver's average, review count and star breakdown, computed from the reviews. */
  getDriverRatingSummary(driverId: number): Promise<DriverRatingSummaryDto>;
}
