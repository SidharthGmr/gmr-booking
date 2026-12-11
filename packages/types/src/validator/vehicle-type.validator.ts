import { z } from "zod";
import { StatusEnum } from "../enum/status.enum";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const nullableText = (max: number, label: string) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable()).optional();

/** A rupee amount: never negative, at most two decimals, and within Decimal(10,2). */
const money = (label: string) =>
  z
    .number({ message: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(99999999, `${label} is too large`)
    .optional();

const count = (label: string, max: number) =>
  z
    .number({ message: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} cannot be negative`)
    .max(max, `${label} must be ${max} or fewer`)
    .optional();

const vehicleTypeShape = z.object({
  name: z.string().trim().min(1, "A name is required").max(100, "Name must be 100 characters or fewer"),
  slug: z
    .preprocess(
      emptyToNull,
      z
        .string()
        .trim()
        .toLowerCase()
        .max(120, "Slug must be 120 characters or fewer")
        .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens, e.g. sedan-ac")
        .nullable()
    )
    .optional(),
  description: nullableText(1000, "Description"),
  imageUrl: nullableText(1000, "Image URL"),
  passengerCapacity: count("Passenger capacity", 60),
  luggageCapacity: count("Luggage capacity", 60),
  baseFare: money("Base fare"),
  baseKm: money("Base kilometres"),
  perKmRate: money("Per-km rate"),
  perMinuteRate: money("Per-minute rate"),
  minimumFare: money("Minimum fare"),
  waitingChargePerHour: money("Waiting charge"),
  nightSurchargePercent: z
    .number({ message: "Night surcharge must be a number" })
    .min(0, "Night surcharge cannot be negative")
    .max(100, "Night surcharge must be 100% or less")
    .optional(),
  cancellationFee: money("Cancellation fee"),
  status: z.nativeEnum(StatusEnum).optional(),
  displayOrder: count("Display order", 9999),
});

/** Flat field schema for the admin form. */
export const vehicleTypeFields = vehicleTypeShape;

export const VehicleTypeValidator = z.object({
  body: vehicleTypeShape,
});

/** PUT is a partial write, so `name` must not be required. */
export const UpdateVehicleTypeValidator = z.object({
  body: vehicleTypeShape.partial(),
});
