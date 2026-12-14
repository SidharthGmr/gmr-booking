import { ChangePasswordDto, LoginDto, RegisterDto, UserRole } from '@taxi/shared';
import { z } from 'zod';
import { isoDateSchema, phoneSchema, SchemaFor, trimmed } from './common.schema';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = z
  .object({
    name: trimmed(2, 100, 'Name'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
    phone: phoneSchema,
    password: passwordSchema,
    role: z.enum([UserRole.CUSTOMER, UserRole.DRIVER, UserRole.AGENT]).default(UserRole.CUSTOMER),
    licenseNumber: z.string().trim().min(5).max(40).optional(),
    licenseExpiry: isoDateSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === UserRole.DRIVER && !data.licenseNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['licenseNumber'],
        message: 'Driving licence number is required for drivers',
      });
    }
    if (data.licenseExpiry && new Date(data.licenseExpiry) < new Date()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['licenseExpiry'],
        message: 'Driving licence has expired',
      });
    }
  }) satisfies SchemaFor<RegisterDto>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
}) satisfies SchemaFor<LoginDto>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
}) satisfies SchemaFor<ChangePasswordDto>;
