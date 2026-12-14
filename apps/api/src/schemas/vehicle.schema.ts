import { CreateVehicleDto, UpdateVehicleDto, VehicleListParams, VehicleType } from '@taxi/shared';
import { z } from 'zod';
import { booleanQuery, listQuerySchema, SchemaFor, trimmed } from './common.schema';

const currentYear = new Date().getFullYear();

export const vehicleShape = {
  make: trimmed(2, 50, 'Make'),
  model: trimmed(1, 50, 'Model'),
  year: z.coerce
    .number()
    .int()
    .min(currentYear - 20, `Vehicles older than ${currentYear - 20} are not accepted`)
    .max(currentYear + 1, 'Invalid manufacturing year'),
  color: trimmed(2, 30, 'Colour'),
  plateNumber: z
    .string()
    .trim()
    .min(4, 'Plate number is too short')
    .max(20, 'Plate number is too long')
    .regex(/^[A-Za-z0-9 -]+$/, 'Plate number may contain letters, digits, spaces and dashes'),
  type: z.nativeEnum(VehicleType),
  seats: z.coerce.number().int().min(2).max(8),
};

export const createVehicleSchema = z.object(vehicleShape) satisfies SchemaFor<CreateVehicleDto>;

export const updateVehicleSchema = z
  .object(vehicleShape)
  .partial()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Provide at least one field to update',
  }) satisfies SchemaFor<UpdateVehicleDto>;

export const vehicleListQuerySchema = listQuerySchema.extend({
  type: z.nativeEnum(VehicleType).optional(),
  isActive: booleanQuery,
}) satisfies SchemaFor<VehicleListParams>;
