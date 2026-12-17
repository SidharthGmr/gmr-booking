import { z } from "zod";
import { PageStatusEnum } from "../enum/page-status.enum";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const nullableText = (max: number, label: string) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable()).optional();

/**
 * Plain object schema. Kept separate from `postFields` because `.superRefine()` returns a
 * ZodEffects, which has no `.partial()` - and the PUT route needs a partial write.
 */
const postShape = z
  .object({
    title: z.string().trim().min(1, "A post title is required").max(250, "Title must be 250 characters or fewer"),
    slug: z
      .preprocess(
        emptyToNull,
        z
          .string()
          .trim()
          .toLowerCase()
          .max(250, "Slug must be 250 characters or fewer")
          .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens, e.g. my-first-post")
          .nullable()
      )
      .optional(),
    excerpt: nullableText(500, "Excerpt"),
    // The API accepts request bodies up to JSON_BODY_LIMIT (1mb), so the body plus every
    // other field has to fit under it with room to spare.
    content: z.string().max(500000, "Post content must be 500,000 characters or fewer").optional(),
    featuredImage: nullableText(1000, "Featured image URL"),
    status: z.nativeEnum(PageStatusEnum).optional(),
    isFeatured: z.boolean().optional(),
    readingMinutes: z
      .number({ message: "Reading time must be a number" })
      .int("Reading time must be a whole number of minutes")
      .min(0, "Reading time cannot be negative")
      .max(600, "Reading time must be 600 minutes or fewer")
      .nullable()
      .optional(),
    tags: z.array(z.string().trim().min(1).max(50, "Each tag must be 50 characters or fewer")).max(25, "A post can carry at most 25 tags").optional(),
    categoryIds: z.array(z.number().int().positive()).max(25, "A post can sit in at most 25 categories").optional(),
    metaTitle: nullableText(255, "Meta title"),
    metaDescription: nullableText(1000, "Meta description"),
    metaKeywords: nullableText(500, "Meta keywords"),
    canonicalUrl: z
      .preprocess(emptyToNull, z.string().trim().url("Canonical URL must be a full URL, e.g. https://example.com/blog/post").max(1000).nullable())
      .optional(),
    robots: nullableText(100, "Robots directive"),
    ogTitle: nullableText(255, "Open Graph title"),
    ogDescription: nullableText(1000, "Open Graph description"),
    ogImageUrl: nullableText(1000, "Open Graph image URL"),
    schemaMarkup: z.array(z.record(z.string(), z.unknown()), { message: "Schema markup must be a list of JSON-LD objects" }).nullable().optional(),
    hideFromSearch: z.boolean().optional(),
  });

/**
 * Publishing an empty article is almost always an accident, and the public route would
 * render a blank page, so it is caught here rather than at render time. On a partial update
 * an absent `content` means "leave it alone", so only an explicitly blank body is rejected.
 */
const refusePublishingEmptyContent = (value: { status?: string; content?: string | undefined }, ctx: z.RefinementCtx) => {
  if (value.status === PageStatusEnum.Published && value.content !== undefined && !value.content.trim()) {
    ctx.addIssue({ code: "custom", path: ["content"], message: "Add some content before publishing this post" });
  }
};

/**
 * Flat field schema, shared by the admin form and the API (same split as
 * cms-page.validator.ts: forms use this, the API uses the body-wrapped exports).
 */
export const postFields = postShape.superRefine((value, ctx) => {
  if (value.status === PageStatusEnum.Published && !value.content?.trim()) {
    ctx.addIssue({ code: "custom", path: ["content"], message: "Add some content before publishing this post" });
  }
});

export const PostValidator = z.object({
  body: postFields,
});

/** PUT is a partial write, so `title` must not be required. */
export const UpdatePostValidator = z.object({
  body: postShape.partial().superRefine(refusePublishingEmptyContent),
});
