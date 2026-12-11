'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAllPosts } from '@/hooks/service-hooks/usePostService';
import { useGetAllCmsPages } from '@/hooks/service-hooks/useCmsPageService';
import { useGetAllContactMessages } from '@/hooks/service-hooks/useContactMessageService';
import { useGetAllSubscribers } from '@/hooks/service-hooks/useSubscriberService';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { PageStatusEnum } from '@cms/types';
import { FilePlus, FileText, Images, Inbox, MailPlus, Newspaper } from 'lucide-react';
import Link from 'next/link';

/**
 * The admin landing page: four counts and the handful of links an editor actually starts
 * from. Each tile owns its own query, so one slow endpoint cannot hold up the rest of the
 * page, and the totals come from `totalRecord` rather than a dedicated stats endpoint -
 * `recordPerPage: 1` keeps the payload to a single row.
 */

const ONE_ROW = { page: 1, recordPerPage: 1 } as const;

function StatTile({ label, value, href, icon: Icon, loading }: { label: string; value: number | undefined; href: string; icon: any; loading: boolean }) {
  return (
    <Link href={href} className="group rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      {loading ? <Skeleton className="mt-1 h-7 w-16" /> : <p className="mt-0.5 text-2xl font-extrabold text-foreground">{value ?? 0}</p>}
    </Link>
  );
}

const SHORTCUTS = [
  { label: 'Write a post', hint: 'Draft a new blog article', href: '/admin/posts/0', icon: FilePlus },
  { label: 'Build a page', hint: 'Add a page to the site', href: '/admin/pages/0', icon: FileText },
  { label: 'Upload media', hint: 'Add images to the library', href: '/admin/media/', icon: Images },
];

export default function DashboardSwitcher() {
  const { currentUser } = useGetCurrentUser();

  const posts = useGetAllPosts(ONE_ROW);
  const pages = useGetAllCmsPages(ONE_ROW);
  const messages = useGetAllContactMessages(ONE_ROW);
  const subscribers = useGetAllSubscribers(ONE_ROW);

  const publishedPosts = useGetAllPosts({ ...ONE_ROW, status: PageStatusEnum.Published });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Welcome back'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Here is what is on the site right now.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Posts" value={posts.data?.data?.data?.totalRecord} href="/admin/posts/" icon={Newspaper} loading={posts.isLoading} />
        <StatTile label="Published" value={publishedPosts.data?.data?.data?.totalRecord} href="/admin/posts/" icon={FileText} loading={publishedPosts.isLoading} />
        <StatTile label="Pages" value={pages.data?.data?.data?.totalRecord} href="/admin/pages/" icon={FileText} loading={pages.isLoading} />
        <StatTile label="Subscribers" value={subscribers.data?.data?.data?.totalRecord} href="/admin/subscribers/" icon={MailPlus} loading={subscribers.isLoading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Start something</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {SHORTCUTS.map((shortcut) => (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                  <shortcut.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{shortcut.label}</span>
                  <span className="block text-xs text-muted-foreground">{shortcut.hint}</span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inbox</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/admin/contact-messages/" className="flex items-center gap-3 rounded-xl border border-border/70 p-4 transition-colors hover:border-primary/40 hover:bg-muted/40">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Inbox className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                {messages.isLoading ? (
                  <Skeleton className="h-6 w-14" />
                ) : (
                  <span className="block text-xl font-extrabold text-foreground">{messages.data?.data?.data?.totalRecord ?? 0}</span>
                )}
                <span className="block text-xs text-muted-foreground">contact messages received</span>
              </span>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
