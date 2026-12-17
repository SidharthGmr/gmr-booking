import { CreateReviewModel, DriverRatingSummaryDto, ListResponseDto, ReviewDto, ReviewFilterParams } from "@cms/types";

export interface IReviewService {
  getAll(filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>>;
  /** The review for one booking; null means the ride has not been rated. */
  getForBooking(bookingId: number): Promise<ReviewDto | null>;
  getDriverSummary(driverId: number): Promise<DriverRatingSummaryDto>;
  /** The reviews received by the driver behind a signed-in account. */
  getForDriverUser(userId: string, filters?: ReviewFilterParams): Promise<ListResponseDto<ReviewDto>>;
  /** One review per completed ride, written only by the customer who took it. */
  create(model: CreateReviewModel, customerUserId: string): Promise<ReviewDto>;
}
