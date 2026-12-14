import {
  AdminAlertListParams,
  DriverTripAction,
  DriverTripActionDto,
  FleetReturnState,
  FleetTripType,
  UpdateFleetReturnStateDto,
  CreateFleetBookingDto,
  CreateFleetCarDto,
  CreateFleetDriverDto,
  FleetAvailabilityParams,
  FleetBookingListParams,
  FleetBookingStatus,
  FleetBookingType,
  FleetCarListParams,
  FleetDriverListParams,
  UpdateFleetBookingDto,
  UpdateFleetBookingStatusDto,
  UpdateFleetCarDto,
  UpdateFleetDriverDto,
  VehicleType,
} from '@taxi/shared';
import { z } from 'zod';
import {
  booleanQuery,
  isoDateSchema,
  listQuerySchema,
  phoneSchema,
  SchemaFor,
  trimmed,
} from './common.schema';
import { vehicleShape } from './vehicle.schema';

const atLeastOneField = (v: object) => Object.keys(v).length > 0;
const atLeastOneFieldMessage = { message: 'Provide at least one field to update' };

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));

// ── Drivers ─────────────────────────────────────────────────────────────────

const fleetDriverShape = {
  name: trimmed(2, 100, 'Name'),
  phone: phoneSchema,
  licenseNumber: z
    .string({ required_error: 'Licence number is required' })
    .trim()
    .min(5, 'Licence number is too short')
    .max(40, 'Licence number is too long'),
  licenseExpiry: isoDateSchema.nullable().optional(),
  isActive: z.boolean().optional(),
  notes: optionalText(500),
};

export const createFleetDriverSchema = z.object(
  fleetDriverShape,
) satisfies SchemaFor<CreateFleetDriverDto>;

export const updateFleetDriverSchema = z
  .object(fleetDriverShape)
  .partial()
  .refine(atLeastOneField, atLeastOneFieldMessage) satisfies SchemaFor<UpdateFleetDriverDto>;

export const fleetDriverListQuerySchema = listQuerySchema.extend({
  isActive: booleanQuery,
}) satisfies SchemaFor<FleetDriverListParams>;

// ── Cars ────────────────────────────────────────────────────────────────────

const fleetCarShape = {
  ...vehicleShape,
  isActive: z.boolean().optional(),
  defaultDriverId: z.string().uuid('Invalid driver').nullable().optional(),
};

export const createFleetCarSchema = z.object(fleetCarShape) satisfies SchemaFor<CreateFleetCarDto>;

export const updateFleetCarSchema = z
  .object(fleetCarShape)
  .partial()
  .refine(atLeastOneField, atLeastOneFieldMessage) satisfies SchemaFor<UpdateFleetCarDto>;

export const fleetCarListQuerySchema = listQuerySchema.extend({
  type: z.nativeEnum(VehicleType).optional(),
  isActive: booleanQuery,
}) satisfies SchemaFor<FleetCarListParams>;

// ── Bookings ────────────────────────────────────────────────────────────────

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use the HH:mm (24-hour) format');

const placeSchema = z.object({
  address: trimmed(3, 300, 'Address'),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

const fleetBookingShape = {
  carId: z.string({ required_error: 'Choose a car' }).uuid('Invalid car'),
  driverId: z.string().uuid('Invalid driver').nullable().optional(),
  customerName: trimmed(2, 100, 'Customer name'),
  customerPhone: phoneSchema,
  from: placeSchema,
  to: placeSchema,
  bookingDate: isoDateSchema,
  type: z.nativeEnum(FleetBookingType),
  startTime: timeSchema.nullable().optional(),
  endTime: timeSchema.nullable().optional(),
  price: z.coerce
    .number({ invalid_type_error: 'Enter a price' })
    .positive('Price must be greater than 0')
    .max(10_000_000, 'Price is too high'),
  notes: optionalText(500),
  tripType: z.nativeEnum(FleetTripType).optional(),
  returnTime: timeSchema.nullable().optional(),
};

export const createFleetBookingSchema = z
  .object({
    ...fleetBookingShape,
    returnForBookingId: z.string().uuid('Invalid booking').nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.tripType === FleetTripType.ROUND_TRIP && !v.returnTime) {
      ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'Return time is required' });
    }
    if (v.type !== FleetBookingType.TIME_SLOT) return;
    if (!v.startTime) {
      ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'Start time is required' });
    }
    if (!v.endTime) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time is required' });
    }
    if (v.startTime && v.endTime && v.endTime <= v.startTime) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'End time must be after start time',
      });
    }
  }) satisfies SchemaFor<CreateFleetBookingDto>;

export const updateFleetBookingSchema = z
  .object(fleetBookingShape)
  .partial()
  .refine(atLeastOneField, atLeastOneFieldMessage) satisfies SchemaFor<UpdateFleetBookingDto>;

export const updateFleetBookingStatusSchema = z.object({
  status: z.enum([
    FleetBookingStatus.ONGOING,
    FleetBookingStatus.COMPLETED,
    FleetBookingStatus.CANCELLED,
  ]),
  reason: z.string().trim().max(300).optional(),
}) satisfies SchemaFor<UpdateFleetBookingStatusDto>;

export const fleetBookingListQuerySchema = listQuerySchema.extend({
  date: isoDateSchema.optional(),
  status: z.nativeEnum(FleetBookingStatus).optional(),
  type: z.nativeEnum(FleetBookingType).optional(),
  carId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  returnState: z.nativeEnum(FleetReturnState).optional(),
}) satisfies SchemaFor<FleetBookingListParams>;

export const updateFleetReturnStateSchema = z.object({
  state: z.literal(FleetReturnState.BACK_AT_BASE),
}) satisfies SchemaFor<UpdateFleetReturnStateDto>;

export const tripTokenParamSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/, 'Invalid trip link'),
});

export const driverTripActionSchema = z.object({
  action: z.nativeEnum(DriverTripAction),
}) satisfies SchemaFor<DriverTripActionDto>;

export const adminAlertListQuerySchema = z.object({
  unreadOnly: booleanQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
}) satisfies SchemaFor<AdminAlertListParams>;

export const fleetAvailabilityQuerySchema = z.object({
  date: isoDateSchema.optional(),
}) satisfies SchemaFor<FleetAvailabilityParams>;
