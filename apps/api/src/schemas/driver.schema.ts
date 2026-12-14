import {
  AvailabilityStatus,
  DriverListParams,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerificationStatus,
  VerifyDriverDto,
} from '@taxi/shared';
import { z } from 'zod';
import { isoDateSchema, listQuerySchema, SchemaFor } from './common.schema';

export const updateDriverProfileSchema = z
  .object({
    licenseNumber: z.string().trim().min(5).max(40).optional(),
    licenseExpiry: isoDateSchema.nullable().optional(),
  })
  .refine((v) => v.licenseNumber !== undefined || v.licenseExpiry !== undefined, {
    message: 'Provide at least one field to update',
  }) satisfies SchemaFor<UpdateDriverProfileDto>;

export const updateAvailabilitySchema = z.object({
  status: z.enum([AvailabilityStatus.ONLINE, AvailabilityStatus.OFFLINE]),
}) satisfies SchemaFor<UpdateAvailabilityDto>;

export const verifyDriverSchema = z
  .object({
    status: z.enum([VerificationStatus.VERIFIED, VerificationStatus.REJECTED]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.status !== VerificationStatus.REJECTED || !!v.note, {
    path: ['note'],
    message: 'Please give the driver a reason for the rejection',
  }) satisfies SchemaFor<VerifyDriverDto>;

export const driverListQuerySchema = listQuerySchema.extend({
  verificationStatus: z.nativeEnum(VerificationStatus).optional(),
  availability: z.nativeEnum(AvailabilityStatus).optional(),
}) satisfies SchemaFor<DriverListParams>;
