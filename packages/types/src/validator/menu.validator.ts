import { z } from 'zod';
import { MenuLocationEnum } from '../enum/menu-location.enum';
import { StatusEnum } from '../enum/status.enum';

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const emptyToNull = (v: unknown) => (v === '' || v == null ? null : v);

/**
 * A menu link may be internal (`/blog`, `/about-us`), an anchor (`#footer`), an absolute URL,
 * or a `mailto:`/`tel:` link. What it must not be is a scheme that executes script when a
 * visitor clicks it, so `javascript:` and `data:` are rejected rather than escaped later.
 */
const SAFE_URL = /^(\/[^\s]*|#[^\s]*|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+)$/i;

/**
 * Flat field schema, shared by the admin form and the API (same split as
 * cms-page.validator.ts: forms use this, the API uses the body-wrapped exports).
 */
const menuShape = z.object({
  name: z.string().trim().min(1, 'A menu name is required').max(150, 'Name must be 150 characters or fewer'),
  slug: z
    .preprocess(
      emptyToNull,
      z
        .string()
        .trim()
        .toLowerCase()
        .max(150, 'Slug must be 150 characters or fewer')
        .regex(SLUG_PATTERN, 'Use lowercase letters, numbers and single hyphens, e.g. footer-company')
        .nullable()
    )
    .optional(),
  location: z.nativeEnum(MenuLocationEnum).optional(),
  description: z.preprocess(emptyToNull, z.string().trim().max(500, 'Description must be 500 characters or fewer').nullable()).optional(),
  status: z.nativeEnum(StatusEnum).optional(),
  displayOrder: z.number().int().min(0, 'Display order cannot be negative').optional(),
});

export const menuFields = menuShape;

export const MenuValidator = z.object({
  body: menuShape,
});

/** PUT is a partial write, so `name` must not be required. */
export const UpdateMenuValidator = z.object({
  body: menuShape.partial(),
});

const menuItemShape = z.object({
  label: z.string().trim().min(1, 'A label is required').max(150, 'Label must be 150 characters or fewer'),
  url: z
    .preprocess(emptyToNull, z.string().trim().max(500, 'URL must be 500 characters or fewer').regex(SAFE_URL, 'Enter a path like /about-us, an anchor like #footer, or a full URL').nullable())
    .optional(),
  cmsPageId: z.number().int().positive().nullable().optional(),
  parentId: z.number().int().positive().nullable().optional(),
  target: z.enum(['_self', '_blank']).optional(),
  icon: z.preprocess(emptyToNull, z.string().trim().max(60, 'Icon name must be 60 characters or fewer').nullable()).optional(),
  displayOrder: z.number().int().min(0, 'Display order cannot be negative').optional(),
  status: z.nativeEnum(StatusEnum).optional(),
});

/**
 * An item has to point somewhere. The check lives here rather than in the service so the
 * admin form shows it inline on the field the author can actually fix.
 */
const requireALink = (value: { url?: string | null; cmsPageId?: number | null }, ctx: z.RefinementCtx) => {
  if (!value.url && value.cmsPageId == null) {
    ctx.addIssue({ code: 'custom', path: ['url'], message: 'Enter a URL or pick a page for this link' });
  }
};

export const menuItemFields = menuItemShape.superRefine(requireALink);

export const MenuItemValidator = z.object({
  body: menuItemFields,
});

/**
 * On a partial update both link fields may be absent, which means "leave the link alone" -
 * so the "must point somewhere" rule only fires when the body actually touches them.
 */
export const UpdateMenuItemValidator = z.object({
  body: menuItemShape.partial().superRefine((value, ctx) => {
    const touchesLink = 'url' in value || 'cmsPageId' in value;
    if (touchesLink && !value.url && value.cmsPageId == null) {
      ctx.addIssue({ code: 'custom', path: ['url'], message: 'Enter a URL or pick a page for this link' });
    }
  }),
});

export const ReorderMenuItemsValidator = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          id: z.number().int().positive(),
          parentId: z.number().int().positive().nullable().optional(),
          displayOrder: z.number().int().min(0),
        })
      )
      .min(1, 'Nothing to reorder'),
  }),
});
