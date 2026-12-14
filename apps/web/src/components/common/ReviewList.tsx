import type { IReview } from '@taxi/shared';
import { MessageSquareQuote } from 'lucide-react';
import { Avatar, EmptyState, StarRating } from '@/components/ui';
import { formatDate } from '@/lib/utils';

export function ReviewList({ reviews, showDriver }: { reviews: IReview[]; showDriver?: boolean }) {
  if (!reviews.length) {
    return (
      <EmptyState
        icon={<MessageSquareQuote className="h-6 w-6" />}
        title="No ratings yet"
        description="Ratings and feedback appear here after riders complete their trips."
      />
    );
  }
  return (
    <ul className="divide-y divide-ink-100">
      {reviews.map((r) => (
        <li key={r.id} className="flex gap-4 p-5">
          <Avatar name={r.customer?.name ?? 'Rider'} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm font-semibold text-ink-900">{r.customer?.name ?? 'Rider'}</p>
              <StarRating value={r.rating} size="sm" />
              <span className="text-xs text-ink-400">{formatDate(r.createdAt)}</span>
            </div>
            {showDriver && r.driver && (
              <p className="mt-0.5 text-xs text-ink-500">
                Driver: <span className="font-medium text-ink-700">{r.driver.name}</span>
              </p>
            )}
            {r.comment ? (
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{r.comment}</p>
            ) : (
              <p className="mt-2 text-sm italic text-ink-400">No written feedback</p>
            )}
            {r.booking && <p className="mt-2 font-mono text-xs text-ink-400">{r.booking.bookingNumber}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RatingDistribution({ distribution }: { distribution: { rating: number; count: number }[] }) {
  const total = distribution.reduce((s, d) => s + d.count, 0) || 1;
  return (
    <div className="space-y-2">
      {distribution.map((d) => (
        <div key={d.rating} className="flex items-center gap-3 text-sm">
          <span className="w-8 font-medium text-ink-600">{d.rating}★</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full bg-brand-400" style={{ width: `${(d.count / total) * 100}%` }} />
          </div>
          <span className="w-8 text-right text-ink-500">{d.count}</span>
        </div>
      ))}
    </div>
  );
}
