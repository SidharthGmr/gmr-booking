import { CreateReviewDto, RATING_MAX, RATING_MIN, ReviewListParams } from '@taxi/shared';
import { z } from 'zod';
import { listQuerySchema, SchemaFor } from './common.schema';

const ratingSchema = z.coerce
  .number()
  .int('Rating must be a whole number')
  .min(RATING_MIN, `Rating must be between ${RATING_MIN} and ${RATING_MAX}`)
  .max(RATING_MAX, `Rating must be between ${RATING_MIN} and ${RATING_MAX}`);

export const createReviewSchema = z.object({
  bookingId: z.string().uuid('Invalid booking id'),
  rating: ratingSchema,
  comment: z.string().trim().max(1000, 'Feedback must be at most 1000 characters').optional(),
}) satisfies SchemaFor<CreateReviewDto>;

export const reviewListQuerySchema = listQuerySchema.extend({
  rating: ratingSchema.optional(),
  driverId: z.string().uuid().optional(),
}) satisfies SchemaFor<ReviewListParams>;
