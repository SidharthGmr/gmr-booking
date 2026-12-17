import { z } from "zod";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

/** A money field: never negative, and capped where Decimal(10,2) stops being exact. */
const money = (label: string) =>
  z.coerce.number({ message: `${label} must be a number` }).min(0, `${label} cannot be negative`).max(99999999, `${label} is too large`);

const optionalDate = (label: string) =>
  z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: `${label} is not a valid date` });

const fareRuleShape = z.object({
  name: z.string().trim().min(1, "Give this rule a name").max(120, "Name must be 120 characters or fewer"),
  vehicleTypeId: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
  baseFare: money("Base fare"),
  baseKm: money("Base kilometres").optional(),
  perKmRate: money("Per-kilometre rate"),
  perMinuteRate: money("Per-minute rate").optional(),
  minimumFare: money("Minimum fare").optional(),
  nightSurchargePercent: z.coerce.number().min(0, "Night surcharge cannot be negative").max(100, "Night surcharge cannot exceed 100%").optional(),
  isActive: z.coerce.boolean().optional(),
  effectiveFrom: optionalDate("Effective from"),
  notes: z.preprocess(emptyToNull, z.string().trim().max(1000, "Notes must be 1000 characters or fewer").nullable()).optional(),
});

export const fareRuleFields = fareRuleShape;

export const FareRuleValidator = z.object({ body: fareRuleShape });

/** The same shape under the name the routes use. */
export const CreateFareRuleValidator = FareRuleValidator;

export const UpdateFareRuleValidator = z.object({ body: fareRuleShape.partial() });
