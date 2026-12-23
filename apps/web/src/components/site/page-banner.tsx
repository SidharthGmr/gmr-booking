import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';

export interface BannerCrumb {
  label: string;
  /** Omitted on the last crumb, which is the current page and so is not a link. */
  href?: string;
}

interface PageBannerProps {
  eyebrow?: string;
  title: string;
  description?: string;
  crumbs?: BannerCrumb[];
}

/**
 * The masthead every public inner page opens with: eyebrow, title, one line of description
 * and the breadcrumb trail. Server-rendered - it holds no state, so it stays out of the
 * client bundle.
 */
export default function PageBanner({ eyebrow, title, description, crumbs = [] }: PageBannerProps) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border/70 bg-muted/30">
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-primary/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-36 lg:px-8">
        {eyebrow ? <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</span> : null}

        <h1 className="mt-1.5 max-w-2xl text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{title}</h1>

        {description ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</p> : null}

        {crumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="mt-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {crumbs.map((crumb, index) => {
                const last = index === crumbs.length - 1;
                return (
                  <Fragment key={crumb.label}>
                    <li>
                      {crumb.href && !last ? (
                        <Link href={crumb.href} className="font-medium transition-colors hover:text-primary">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span aria-current={last ? 'page' : undefined} className="font-semibold text-foreground">
                          {crumb.label}
                        </span>
                      )}
                    </li>
                    {last ? null : (
                      <li aria-hidden>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </li>
                    )}
                  </Fragment>
                );
              })}
            </ol>
          </nav>
        ) : null}
      </div>
    </section>
  );
}
