import {
  BookingListParams,
  BookingStatus,
  CancelBookingDto,
  CreateBookingDto,
  UpdateBookingStatusDto,
} from '@taxi/shared';
import { z } from 'zod';
import { isoDateSchema, listQuerySchema, SchemaFor, trimmed } from './common.schema';
import { coordinatesSchema } from './fare.schema';

const locationInputSchema = coordinatesSchema.extend({
  address: trimmed(3, 300, 'Address'),
});

export const createBookingSchema = z.object({
  pickup: locationInputSchema,
  dropoff: locationInputSchema,
}) satisfies SchemaFor<CreateBookingDto>;

export const updateBookingStatusSchema = z.object({
  status: z.enum([BookingStatus.ARRIVED, BookingStatus.STARTED, BookingStatus.COMPLETED]),
  // Start code the rider shares with the driver; the service enforces when it is required.
  otp: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'The start code is 4 digits')
    .optional(),
}) satisfies SchemaFor<UpdateBookingStatusDto>;

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional(),
}) satisfies SchemaFor<CancelBookingDto>;

export const bookingListQuerySchema = listQuerySchema.extend({
  status: z.nativeEnum(BookingStatus).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
}) satisfies SchemaFor<BookingListParams>;
