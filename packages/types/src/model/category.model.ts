import { Status } from "../enum/status.enum";

export interface CategoryModel {
  name: string;
  /** Generated from the name when omitted; always normalised server-side. */
  slug?: string;
  description?: string | null;
  /** Optional tile art. */
  images?: string[];
  parentId?: number | null;
  status: Status;
  displayOrder?: number;
  metadata?: Record<string, unknown> | null;
}
