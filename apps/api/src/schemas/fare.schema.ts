import {
  CreateFareRuleDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  UpdateFareRuleDto,
} from '@taxi/shared';
import { z } from 'zod';
import { booleanQuery, listQuerySchema, SchemaFor, trimmed } from './common.schema';

export const coordinatesSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

export const fareEstimateSchema = z.object({
  pickup: coordinatesSchema,
  dropoff: coordinatesSchema,
}) satisfies SchemaFor<FareEstimateRequestDto>;

const money = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(100_000, `${label} is too large`)
    .multipleOf(0.01, `${label} can have at most 2 decimals`);

const fareShape = {
  name: trimmed(3, 80, 'Name'),
  baseFare: money('Base fare'),
  perKmRate: money('Per-km rate').refine((v) => v > 0, 'Per-km rate must be greater than 0'),
  minimumFare: money('Minimum fare'),
};

export const createFareRuleSchema = z
  .object({ ...fareShape, isActive: z.boolean().optional() }) satisfies SchemaFor<CreateFareRuleDto>;

export const updateFareRuleSchema = z
  .object(fareShape)
  .partial()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Provide at least one field to update',
  }) satisfies SchemaFor<UpdateFareRuleDto>;

export const fareRuleListQuerySchema = listQuerySchema.extend({
  isActive: booleanQuery,
}) satisfies SchemaFor<FareRuleListParams>;
