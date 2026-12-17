import { PageStatus } from "../enum/page-status.enum";
import { PageFilterParams } from "./page.params";

export interface PostFilterParams extends PageFilterParams {
  /** Omitted means every status. */
  status?: PageStatus | null;
  /** Restrict to posts filed under this category. */
  categoryId?: number | null;
  /** Restrict to posts carrying this tag. */
  tag?: string | null;
  isFeatured?: boolean;
  /** Include soft-deleted rows. Off by default, so `deletedAt` rows stay hidden. */
  includeDeleted?: boolean;
}
