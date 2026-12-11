'use client';
import RecordTimestamps from '@/components/common/record-timestamps';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { PostListItemDto } from '@cms/types';
import { ColumnDef } from '@tanstack/react-table';
import { ExternalLink, Newspaper, Pencil, Star, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

// Table layout for the posts list. Sorting is driven by the toolbar's Sort control, not the headers.
export const usePostColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<PostListItemDto>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        enableSorting: false,
        header: () => <span className={HEADER}>Post</span>,
        cell: ({ row }) => {
          const post = row.original;
          return (
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
                {post.featuredImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.featuredImage} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Newspaper className="h-4 w-4 text-muted-foreground/40" />
                )}
              </span>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => editRecord(post.id)}
                  className="flex max-w-[260px] items-center gap-1.5 text-left text-sm font-semibold hover:underline"
                  title={post.title}
                >
                  <span className="truncate">{post.title}</span>
                  {post.isFeatured ? <Star className="h-3.5 w-3.5 shrink-0 fill-current text-amber-500" aria-label="Featured" /> : null}
                </button>
                <p className="truncate text-[11px] text-muted-foreground">/blog/{post.slug}</p>
              </div>
            </div>
          );
        },
        meta: { sortingKey: 'title', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        enableSorting: false,
        header: () => <span className={HEADER}>Status</span>,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { sortingKey: 'status' },
      },
      {
        id: 'categories',
        enableSorting: false,
        header: () => <span className={HEADER}>Categories</span>,
        cell: ({ row }) => {
          const categories = row.original.categories ?? [];
          if (categories.length === 0) return <span className="text-xs text-muted-foreground">—</span>;
          return (
            <div className="flex max-w-[220px] flex-wrap gap-1">
              {categories.slice(0, 2).map((category) => (
                <span key={category.id} className="truncate rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {category.name}
                </span>
              ))}
              {categories.length > 2 ? <span className="text-[11px] text-muted-foreground">+{categories.length - 2}</span> : null}
            </div>
          );
        },
        meta: { thClassName: 'hidden sm:table-cell', tdClassName: 'hidden sm:table-cell' },
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        enableSorting: false,
        header: () => <span className={HEADER}>Added / Updated</span>,
        cell: ({ row }) => <RecordTimestamps createdAt={row.original.createdAt} updatedAt={row.original.updatedAt} />,
        meta: { sortingKey: 'createdAt', thClassName: 'hidden md:table-cell', tdClassName: 'hidden md:table-cell' },
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-0.5">
            <Button
              asChild
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              aria-label={`Open /blog/${row.original.slug}`}
              title="Open live post"
            >
              <a href={`/blog/${row.original.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => editRecord(row.original.id)}
              aria-label={`Edit ${row.original.title}`}
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => deleteRecord(row.original.id)}
              aria-label={`Delete ${row.original.title}`}
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
        meta: { thClassName: 'w-32 pr-4', tdClassName: 'pr-4' },
      },
    ],
    [editRecord, deleteRecord]
  );
