/** What the rate-your-ride form sends. The driver is taken from the booking, never the body. */
export interface CreateReviewModel {
  bookingId: number;
  /** 1 - 5. */
  rating: number;
  comment?: string | null;
}
