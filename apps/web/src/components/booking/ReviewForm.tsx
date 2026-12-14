import { useState } from 'react';
import { Button, StarRating, Textarea } from '@/components/ui';
import { useCreateReview } from '@/hooks/service-hooks/useReviewService';

const PROMPTS: Record<number, string> = {
  1: 'Sorry to hear that. What went wrong?',
  2: 'What could have been better?',
  3: 'Thanks! Anything we could improve?',
  4: 'Great! What did you like?',
  5: 'Awesome! Tell your driver what made it great.',
};

export function ReviewForm({ bookingId, driverName }: { bookingId: string; driverName: string }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const createReview = useCreateReview();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return;
        createReview.mutate({ bookingId, rating, comment: comment.trim() || undefined });
      }}
    >
      <div className="text-center">
        <p className="text-sm text-ink-600">How was your ride with {driverName.split(' ')[0]}?</p>
        <div className="mt-2 flex justify-center">
          <StarRating value={rating} onChange={setRating} size="lg" />
        </div>
      </div>
      {rating > 0 && (
        <div className="animate-fade-in space-y-4">
          <Textarea
            label={PROMPTS[rating]}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            placeholder="Optional feedback"
            hint={`${comment.length}/1000`}
          />
          <Button type="submit" fullWidth loading={createReview.isPending}>
            Submit rating
          </Button>
        </div>
      )}
    </form>
  );
}
