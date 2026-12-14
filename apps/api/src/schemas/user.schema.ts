import {
  UpdateProfileDto,
  UpdateUserStatusDto,
  UserListParams,
  UserRole,
  UserStatus,
} from '@taxi/shared';
import { z } from 'zod';
import { listQuerySchema, phoneSchema, SchemaFor, trimmed } from './common.schema';

export const updateProfileSchema = z
  .object({
    name: trimmed(2, 100, 'Name').optional(),
    phone: phoneSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.phone !== undefined, {
    message: 'Provide at least one field to update',
  }) satisfies SchemaFor<UpdateProfileDto>;

export const updateUserStatusSchema = z.object({
  status: z.nativeEnum(UserStatus),
}) satisfies SchemaFor<UpdateUserStatusDto>;

export const userListQuerySchema = listQuerySchema.extend({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
}) satisfies SchemaFor<UserListParams>;
