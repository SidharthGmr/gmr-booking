import { Review } from '@prisma/client';
import { IReview } from '@taxi/shared';
import { ReviewWithRelations } from '../database/prisma.includes';
import { toIso, toIsoOrNull } from '../utils/serialize';
import { toContactModel } from './user.mapper';

export const toReviewModel = (review: Review): IReview => ({
  id: review.id,
  bookingId: review.bookingId,
  customerId: review.customerId,
  driverId: review.driverId,
  rating: review.rating,
  comment: review.comment,
  createdAt: toIso(review.createdAt),
});

export const toReviewWithRelationsModel = (review: ReviewWithRelations): IReview => ({
  ...toReviewModel(review),
  customer: toContactModel(review.customer),
  driver: { id: review.driver.id, name: review.driver.user.name },
  booking: {
    id: review.booking.id,
    bookingNumber: review.booking.bookingNumber,
    completedAt: toIsoOrNull(review.booking.completedAt),
  },
});
