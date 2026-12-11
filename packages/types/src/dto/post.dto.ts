import { PageStatus } from "../enum/page-status.enum";

/** A category as it appears nested inside a post payload. */
export interface PostCategoryDto {
  id: number;
  name: string;
  slug: string;
}

/** Admin-facing blog post record. */
export interface PostDto {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  status: PageStatus;
  isFeatured: boolean;
  publishedAt: Date | string | null;
  readingMinutes: number | null;
  tags: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  canonicalUrl: string | null;
  robots: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  schemaMarkup: unknown[] | null;
  hideFromSearch: boolean;
  categories: PostCategoryDto[];
  createdById: string;
  updatedById: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** The slimmer row the admin list and public index render; the body is left out. */
export interface PostListItemDto {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  featuredImage: string | null;
  status: PageStatus;
  isFeatured: boolean;
  publishedAt: Date | string | null;
  readingMinutes: number | null;
  tags: string[];
  categories: PostCategoryDto[];
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** Everything the public article page needs; nothing an anonymous visitor should not see. */
export interface PublicPostDto {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  publishedAt: Date | string | null;
  readingMinutes: number | null;
  tags: string[];
  categories: PostCategoryDto[];
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  canonicalUrl: string | null;
  robots: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  schemaMarkup: unknown[] | null;
}

/** One row of the blog's sitemap section. */
export interface PostSitemapEntryDto {
  slug: string;
  updatedAt: Date | string | null;
}
