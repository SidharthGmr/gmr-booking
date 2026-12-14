import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, SortOrder } from '@taxi/shared';
import { z } from 'zod';

/**
 * Binds a zod schema to a shared DTO/params type at compile time:
 * if the DTO in @taxi/shared changes, the schema stops compiling.
 */
export type SchemaFor<T> = z.ZodType<T, z.ZodTypeDef, unknown>;

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

export const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number (10–15 digits, optional +)');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD format')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');

/** Query-string booleans arrive as "true" / "false". */
export const booleanQuery = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(100).optional().transform((v) => v || undefined),
  sortOrder: z.nativeEnum(SortOrder).default(SortOrder.DESC),
});
