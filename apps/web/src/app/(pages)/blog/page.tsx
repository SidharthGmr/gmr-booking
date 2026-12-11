import PageBanner from '@/components/storefront/page-banner';
import config from '@/config';
import { BLOG } from '@/data/theme.config';
import { ListResponseDto, PostListItemDto } from '@cms/types';
import { ArrowRight, Newspaper } from 'lucide-react';
import { Metadata } from 'next';
import Link from 'next/link';

/**
 * Public blog index at /blog.
 *
 * Fetched on the server so the listing is in the initial HTML for crawlers. The API's
 * `/posts/public` endpoint only ever returns Published, non-deleted rows, so there is no way
 * for a draft to leak through a crafted query string here.
 */

export const metadata: Metadata = {
  title: `Blog - ${config.appName}`,
  description: BLOG.body,
};

const PAGE_SIZE = 12;

interface BlogIndexProps {
  searchParams: { page?: string; tag?: string; categoryId?: string };
}

const fetchPosts = async (page: number, tag?: string, categoryId?: string): Promise<ListResponseDto<PostListItemDto> | null> => {
  const query = new URLSearchParams({ page: String(page), recordPerPage: String(PAGE_SIZE) });
  if (tag) query.set('tag', tag);
  if (categoryId) query.set('categoryId', categoryId);

  const response = await fetch(`${config.apiBaseUrl}/posts/public?${query.toString()}`, {
    headers: { clientId: config.clientId },
    cache: 'no-store',
  });
  if (!response.ok) return null;

  const body = (await response.json()) as { success: boolean; data?: ListResponseDto<PostListItemDto> };
  return body.success ? (body.data ?? null) : null;
};

const dateLabel = (value: Date | string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
};

export default async function BlogIndexPage({ searchParams }: BlogIndexProps) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const result = await fetchPosts(page, searchParams.tag, searchParams.categoryId);

  const posts = result?.data ?? [];
  const total = result?.totalRecord ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Paging links keep whichever filter brought the visitor here.
  const pageHref = (target: number) => {
    const query = new URLSearchParams();
    if (target > 1) query.set('page', String(target));
    if (searchParams.tag) query.set('tag', searchParams.tag);
    if (searchParams.categoryId) query.set('categoryId', searchParams.categoryId);
    const suffix = query.toString();
    return suffix ? `/blog?${suffix}` : '/blog';
  };

  return (
    <main>
      <PageBanner eyebrow={BLOG.eyebrow} title={BLOG.title} description={BLOG.body} crumbs={[{ label: 'Home', href: '/' }, { label: 'Blog' }]} />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {posts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border py-20 text-center">
            <Newspaper className="h-7 w-7 text-muted-foreground/40" />
            <p className="text-sm font-semibold text-foreground">Nothing published yet</p>
            <p className="text-sm text-muted-foreground">Check back soon - the first article is on its way.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const published = dateLabel(post.publishedAt);
              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
                >
                  {post.featuredImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.featuredImage} alt="" loading="lazy" className="h-44 w-full object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-44 w-full items-center justify-center bg-muted/40">
                      <Newspaper className="h-7 w-7 text-muted-foreground/30" />
                    </span>
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {post.categories[0] ? <span className="text-primary">{post.categories[0].name}</span> : null}
                      {published ? <span>{published}</span> : null}
                      {post.readingMinutes ? <span>{post.readingMinutes} min read</span> : null}
                    </div>

                    <h2 className="mt-3 text-base font-bold leading-snug text-foreground">
                      <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary">
                        {post.title}
                      </Link>
                    </h2>

                    {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p> : null}

                    <Link href={`/blog/${post.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      Read more
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {lastPage > 1 ? (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3 text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="rounded-full border border-border px-4 py-2 font-semibold transition-colors hover:border-primary/40">
                Previous
              </Link>
            ) : null}
            <span className="text-muted-foreground">
              Page {page} of {lastPage}
            </span>
            {page < lastPage ? (
              <Link href={pageHref(page + 1)} className="rounded-full border border-border px-4 py-2 font-semibold transition-colors hover:border-primary/40">
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </section>
    </main>
  );
}
