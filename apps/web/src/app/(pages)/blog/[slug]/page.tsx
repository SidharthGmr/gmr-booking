import PageBanner from '@/components/storefront/page-banner';
import config from '@/config';
import { PublicPostDto } from '@cms/types';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';

/**
 * Public article page at /blog/<slug>.
 *
 * Fetched on the server so the body, SEO tags and JSON-LD are in the initial HTML. The API
 * answers 404 for drafts exactly as it does for a slug that never existed, so an unpublished
 * post is not discoverable from here.
 */

interface BlogPostPageProps {
  params: { slug: string };
}

// Next memoizes identical fetch() calls within one render, so generateMetadata and the page
// component share one request.
const fetchPost = async (slug: string): Promise<PublicPostDto | null> => {
  const response = await fetch(`${config.apiBaseUrl}/posts/public/${encodeURIComponent(slug)}`, {
    headers: { clientId: config.clientId },
    cache: 'no-store',
  });
  if (!response.ok) return null;

  const body = (await response.json()) as { success: boolean; data?: PublicPostDto };
  return body.success ? (body.data ?? null) : null;
};

const dateLabel = (value: Date | string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
};

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  // notFound() belongs here rather than only in the component: metadata resolves first, and a
  // notFound() raised after it leaves the response committed as 200.
  const post = await fetchPost(params.slug);
  if (!post) notFound();

  return {
    title: `${post.metaTitle || post.title} - ${config.appName}`,
    ...(post.metaDescription || post.excerpt ? { description: post.metaDescription || post.excerpt || undefined } : {}),
    ...(post.metaKeywords ? { keywords: post.metaKeywords } : {}),
    ...(post.canonicalUrl ? { alternates: { canonical: post.canonicalUrl } } : {}),
    ...(post.robots ? { robots: post.robots } : {}),
    openGraph: {
      type: 'article',
      title: post.ogTitle || post.title,
      ...(post.ogDescription || post.excerpt ? { description: post.ogDescription || post.excerpt || undefined } : {}),
      ...(post.ogImageUrl || post.featuredImage ? { images: [post.ogImageUrl || (post.featuredImage as string)] } : {}),
      ...(post.publishedAt ? { publishedTime: new Date(post.publishedAt).toISOString() } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const post = await fetchPost(params.slug);
  if (!post) notFound();

  const published = dateLabel(post.publishedAt);
  // `schemaMarkup` is author-controlled JSON-LD; @graph structures pass through untouched.
  const schemaBlocks = Array.isArray(post.schemaMarkup) ? post.schemaMarkup : [];

  return (
    <main>
      <PageBanner
        eyebrow={post.categories[0]?.name ?? 'Blog'}
        title={post.title}
        {...(post.excerpt ? { description: post.excerpt } : {})}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: post.title }]}
      />

      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {published ? <span>{published}</span> : null}
          {post.readingMinutes ? <span>{post.readingMinutes} min read</span> : null}
        </div>

        {post.featuredImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.featuredImage} alt="" className="mt-6 w-full rounded-3xl border border-border/70 object-cover shadow-sm" />
        ) : null}

        {/* The body is admin-authored HTML from the editor, the same trust boundary the CMS
            page renderer already works within. */}
        <div
          className="prose prose-slate mt-8 max-w-none dark:prose-invert prose-headings:font-extrabold prose-headings:tracking-tight prose-a:text-primary"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {post.tags.length > 0 ? (
          <ul className="mt-10 flex flex-wrap gap-2 border-t border-border/70 pt-6">
            {post.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                #{tag}
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      {schemaBlocks.map((block, index) => (
        // eslint-disable-next-line react/no-danger
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }} />
      ))}
    </main>
  );
}
