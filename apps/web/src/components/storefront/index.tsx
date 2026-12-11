'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { BLOG, BRAND, HERO, NEWSLETTER, PROMO_TILES, TESTIMONIALS, TRUST_ITEMS, WIDE_PROMO } from '@/data/theme.config';
import { useGetAllPublicPosts } from '@/hooks/service-hooks/usePostService';
import { useSubscribePublic } from '@/hooks/service-hooks/useSubscriberService';
import { PostListItemDto } from '@cms/types';
import { ArrowRight, Check, Loader2, Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

/**
 * The public home page.
 *
 * The only live section is the post strip, which reads the three most recent published posts
 * straight from the API; everything else is display copy from `theme.config.ts`, which is the
 * one file to edit when rebranding the site.
 */

const dateLabel = (value: Date | string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
};

function PostCard({ post }: { post: PostListItemDto }) {
  const published = dateLabel(post.publishedAt);

  return (
    <article className="group flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {post.categories[0] ? <span className="text-primary">{post.categories[0].name}</span> : null}
        {published ? <span>{published}</span> : null}
        {post.readingMinutes ? <span>{post.readingMinutes} min read</span> : null}
      </div>

      <h3 className="mt-3 text-base font-bold leading-snug text-foreground">
        <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary">
          {post.title}
        </Link>
      </h3>

      {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p> : null}

      <Link href={`/blog/${post.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        Read more
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </article>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const { mutateAsync, isPending } = useSubscribePublic();

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    try {
      await mutateAsync({ email: trimmed });
      setDone(true);
      setEmail('');
    } catch {
      toast.error('Could not sign you up. Please try again.');
    }
  };

  if (done) {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold text-storefront-surface-heading">
        <Check className="h-4 w-4" /> You are on the list.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
      <Input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder={NEWSLETTER.placeholder}
        aria-label="Email address"
        className="h-12 rounded-full bg-background px-5"
      />
      <Button type="submit" disabled={isPending} className="h-12 shrink-0 gap-2 rounded-full px-7 font-bold">
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {NEWSLETTER.cta}
      </Button>
    </form>
  );
}

export default function Storefront() {
  const { data, isLoading } = useGetAllPublicPosts({ page: 1, recordPerPage: 3 });
  const posts = data?.data?.data?.data ?? [];

  return (
    <main>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border/70 bg-muted/30">
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-primary/10 blur-[130px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            {HERO.badge}
          </span>

          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
            {HERO.headline.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">{HERO.body}</p>

          <Link
            href={HERO.cta.href}
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
          >
            {HERO.cta.label}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border/70">
        <ul className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {TRUST_ITEMS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-foreground">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Promo tiles */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROMO_TILES.map((tile) => (
            <div key={tile.title} className={`rounded-3xl p-7 shadow-sm ${tile.tone}`}>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] opacity-80">{tile.badge}</span>
              <h3 className="mt-2 text-lg font-extrabold leading-snug">{tile.title}</h3>
              <p className="mt-1 text-sm opacity-80">{tile.from}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Wide promo */}
      <section className="border-y border-border/70 bg-muted/30">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{WIDE_PROMO.eyebrow}</span>
            <h2 className="mt-1.5 max-w-xl text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{WIDE_PROMO.title}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">{WIDE_PROMO.body}</p>

            <Link href={WIDE_PROMO.cta.href} className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              {WIDE_PROMO.cta.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ul className="grid content-start gap-3">
            {WIDE_PROMO.points.map((point) => (
              <li key={point} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
                <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Check className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium text-foreground">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Latest posts - the one section backed by live data */}
      <section id="blog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{BLOG.eyebrow}</span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{BLOG.title}</h2>
            <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">{BLOG.body}</p>
          </div>

          <Link href={BLOG.cta.href} className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
            {BLOG.cta.label}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            [0, 1, 2].map((key) => <Skeleton key={key} className="h-56 rounded-2xl" />)
          ) : posts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No posts published yet.</p>
          ) : (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y border-border/70 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">What readers say</h2>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <li key={item.name} className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm">
                <span className="flex gap-0.5 text-primary" aria-label={`${item.rating} out of 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} className={`h-4 w-4 ${index < item.rating ? 'fill-current' : 'opacity-30'}`} />
                  ))}
                </span>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{item.quote}</p>
                <p className="mt-4 text-sm font-bold text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">{item.role}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-3xl bg-storefront-surface px-6 py-12 text-storefront-surface-foreground shadow-xl sm:px-10">
          <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-storefront-accent/25 blur-[120px]" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-storefront-surface-muted">{NEWSLETTER.eyebrow}</span>
              <h2 className="mt-1.5 max-w-lg text-2xl font-extrabold tracking-tight text-storefront-surface-heading sm:text-3xl">{NEWSLETTER.headline}</h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-storefront-surface-muted">{NEWSLETTER.body}</p>
            </div>

            <div className="shrink-0">
              <NewsletterForm />
              <p className="mt-2 text-xs text-storefront-surface-muted">{NEWSLETTER.note}</p>
            </div>
          </div>

          <p className="relative mt-10 border-t border-storefront-surface-border pt-6 text-sm text-storefront-surface-muted">{BRAND.tagline}</p>
        </div>
      </section>
    </main>
  );
}
