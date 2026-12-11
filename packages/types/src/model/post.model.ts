import { PageStatus } from "../enum/page-status.enum";

export interface CreatePostModel {
  title: string;
  /** Generated from the title when omitted; always normalised server-side. */
  slug?: string | null;
  excerpt?: string | null;
  content?: string;
  featuredImage?: string | null;
  status?: PageStatus;
  isFeatured?: boolean;
  /** Set automatically the first time the post reaches Published. */
  publishedAt?: Date | string | null;
  readingMinutes?: number | null;
  tags?: string[];
  /** Category ids; replaces the whole set on update. */
  categoryIds?: number[];
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  canonicalUrl?: string | null;
  robots?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImageUrl?: string | null;
  schemaMarkup?: unknown[] | null;
  hideFromSearch?: boolean;
}

export type UpdatePostModel = Partial<CreatePostModel>;
