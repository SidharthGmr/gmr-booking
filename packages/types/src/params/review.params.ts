import { PageFilterParams } from "./page.params";

export interface ReviewFilterParams extends PageFilterParams {
  driverId?: number | null;
  customerId?: string | null;
  /** Only reviews at or below this many stars - how an admin finds the complaints. */
  maxRating?: number | null;
  minRating?: number | null;
}
