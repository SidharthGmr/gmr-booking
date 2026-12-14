export interface CreateReviewDto {
  bookingId: string;
  /** 1–5 stars. */
  rating: number;
  comment?: string;
}
