import { z } from "zod";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const reviewShape = z.object({
  bookingId: z.coerce.number().int().positive("Choose the ride you are rating"),
  rating: z.coerce
    .number({ message: "Choose a rating" })
    .int("Give a whole number of stars")
    .min(1, "The lowest rating is 1 star")
    .max(5, "The highest rating is 5 stars"),
  comment: z.preprocess(emptyToNull, z.string().trim().max(2000, "Feedback must be 2000 characters or fewer").nullable()).optional(),
});

export const ReviewValidator = z.object({ body: reviewShape });

/** The same shape under the name the routes use. */
export const CreateReviewValidator = ReviewValidator;

export const reviewFields = reviewShape;
