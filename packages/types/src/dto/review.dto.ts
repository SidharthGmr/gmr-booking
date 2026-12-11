/** A customer's verdict on a completed ride. One per booking. */
export interface ReviewDto {
  id: number;
  bookingId: number;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  driverId: number;
  driverName: string;
  /** 1 - 5. */
  rating: number;
  comment: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/**
 * A driver's standing, computed from their reviews rather than stored opinion.
 *
 * `breakdown` is how many reviews each star count drew, so a 4.2 made of forty fives and
 * five ones reads differently from a flat forty-fives.
 */
export interface DriverRatingSummaryDto {
  driverId: number;
  driverName: string;
  /** Null until the first review lands - not 0, which would read as "rated badly". */
  averageRating: number | null;
  reviewCount: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}
