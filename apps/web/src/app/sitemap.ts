import config from '@/config';
import { CmsPageSitemapEntryDto, PostSitemapEntryDto } from '@cms/types';
import { MetadataRoute } from 'next';

/**
 * Dynamic sitemap at /sitemap.xml: the fixed public routes, every published indexable CMS
 * page, and every published post. Both API endpoints already leave out drafts and anything
 * hidden from search; the pages endpoint additionally drops sitemap-excluded and gated
 * (password/condition) pages.
 */

export const revalidate = 3600;

const BASE = (config.appUrl || 'http://localhost:3000').replace(/\/+$/, '');

const STATIC_ROUTES: MetadataRoute.Sitemap = [
  { url: `${BASE}/`, priority: 1 },
  { url: `${BASE}/blog/`, priority: 0.9 },
  { url: `${BASE}/about-us/`, priority: 0.5 },
  { url: `${BASE}/contact-us/`, priority: 0.5 },
];

/** One endpoint's failure must not take the rest of the sitemap down with it. */
async function fetchEntries<T>(path: string): Promise<T[]> {
  try {
    const response = await fetch(`${config.apiBaseUrl}${path}`, {
      headers: { clientId: config.clientId },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];

    const body = (await response.json()) as { success: boolean; data?: T[] };
    return body.data ?? [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, posts] = await Promise.all([
    fetchEntries<CmsPageSitemapEntryDto>('/cms-pages/public/sitemap'),
    fetchEntries<PostSitemapEntryDto>('/posts/sitemap'),
  ]);

  return [
    ...STATIC_ROUTES,
    ...pages.map((page) => ({
      url: `${BASE}/${page.slug}/`,
      lastModified: new Date(page.updatedAt ?? page.createdAt),
      priority: page.sitemapPriority,
    })),
    ...posts.map((post) => ({
      url: `${BASE}/blog/${post.slug}/`,
      ...(post.updatedAt ? { lastModified: new Date(post.updatedAt) } : {}),
      priority: 0.7,
    })),
  ];
}
