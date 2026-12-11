'use client';
import StatusBadge from '@/components/common/status-badge';
import config from '@/config';
import { cn } from '@/lib/utils';
import { PageStatus, PageStatusEnum } from '@cms/types';
import { ExternalLink, Globe, ImageIcon, Lock, ShieldQuestion } from 'lucide-react';

const siteHost = () => {
  const raw = config.appUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  return raw.replace(/^https?:\/\//, '').replace(/\/+$/, '') || 'your-site';
};

/** What each status means for a visitor, in one sentence - the dropdown never said. */
const STATUS_MEANING: Record<PageStatus, string> = {
  Draft: 'Only admins can see this page. Publish it when it is ready.',
  Published: 'Live. Visitors can open this page.',
  Unpublished: 'Taken offline. Visitors get a “page not found”.',
  Archived: 'Archived. Hidden from visitors and kept for reference.',
};

interface StatusPanelProps {
  status: PageStatus;
  isNew: boolean;
  savedSlug: string | null;
  passwordEnabled: boolean;
  conditionEnabled: boolean;
  hideFromSearch: boolean;
}

/**
 * The sidebar's answer to "who can see this right now?". Status is changed only by the action
 * buttons at the top; this panel explains the current state instead of offering a second,
 * competing control for it.
 */
export function StatusPanel({ status, isNew, savedSlug, passwordEnabled, conditionEnabled, hideFromSearch }: StatusPanelProps) {
  const live = status === PageStatusEnum.Published && !!savedSlug;
  const gated = passwordEnabled || conditionEnabled;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Status</h2>
        {isNew ? <StatusBadge status="Draft" label="Not saved yet" /> : <StatusBadge status={status} />}
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">{isNew ? 'This page has not been saved. Save it as a draft or publish it straight away.' : STATUS_MEANING[status]}</p>

      <ul className="space-y-2 border-t pt-3 text-xs">
        <li className="flex items-center gap-2">
          {gated ? <Lock className="h-3.5 w-3.5 text-amber-600" /> : <Globe className="h-3.5 w-3.5 text-muted-foreground" />}
          <span className={cn(gated && 'font-medium text-foreground')}>
            {passwordEnabled && conditionEnabled
              ? 'Needs a password or a form submission'
              : passwordEnabled
                ? 'Password protected'
                : conditionEnabled
                  ? 'Unlocked by a form submission'
                  : 'Open to anyone with the link'}
          </span>
        </li>
        <li className="flex items-center gap-2">
          <ShieldQuestion className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{hideFromSearch ? 'Hidden from search engines' : 'Visible to search engines'}</span>
        </li>
      </ul>

      {live ? (
        <a
          href={`/${savedSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary"
        >
          <span className="truncate">/{savedSlug}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </a>
      ) : null}
    </div>
  );
}

interface SearchPreviewProps {
  title: string;
  slug: string;
  description: string;
}

/** Roughly what a search result looks like, so the meta fields stop being abstract. */
export function SearchPreview({ title, slug, description }: SearchPreviewProps) {
  const host = siteHost();
  return (
    <div className="rounded-lg border bg-background p-4">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Search result preview</p>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">
          <Globe className="h-3 w-3" />
        </span>
        <span className="truncate">
          {host} › {slug || '…'}
        </span>
      </div>
      <p className={cn('mt-1.5 line-clamp-1 text-lg leading-snug', title ? 'text-[#1a0dab] dark:text-[#8ab4f8]' : 'text-muted-foreground')}>
        {title || 'Your page title appears here'}
      </p>
      <p className={cn('mt-0.5 line-clamp-2 text-sm leading-relaxed', description ? 'text-muted-foreground' : 'italic text-muted-foreground/70')}>
        {description || 'Add a meta description - without one, search engines pick a snippet from the page themselves.'}
      </p>
    </div>
  );
}

interface SocialPreviewProps {
  title: string;
  description: string;
  image: string;
}

/** How a shared link renders as a card on social platforms and chat apps. */
export function SocialPreview({ title, description, image }: SocialPreviewProps) {
  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <p className="border-b px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Share card preview</p>
      <div className="flex aspect-[1.91/1] items-center justify-center bg-muted/50">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
            <ImageIcon className="h-6 w-6 opacity-40" />
            No share image
          </span>
        )}
      </div>
      <div className="space-y-0.5 px-4 py-3">
        <p className="text-[11px] uppercase text-muted-foreground">{siteHost()}</p>
        <p className="line-clamp-1 text-sm font-semibold">{title || 'Page title'}</p>
        <p className="line-clamp-2 text-xs text-muted-foreground">{description || 'Page description'}</p>
      </div>
    </div>
  );
}
