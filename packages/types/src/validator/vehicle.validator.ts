import { z } from "zod";
import { FuelTypeEnum, VehicleStatusEnum } from "../enum/fleet.enum";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const nullableText = (max: number, label: string) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable()).optional();

const nullableDate = (label: string) =>
  z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: `${label} is not a valid date` });

/**
 * Indian registration plates: two letters, two digits, one or two letters, four digits
 * (MH12AB1234). Spaces and hyphens are stripped before the test, since that is how people
 * write them, and the value is stored uppercase without separators.
 */
const REGISTRATION_PATTERN = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;

const vehicleShape = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(1, "A registration number is required")
    .max(20, "Registration number must be 20 characters or fewer")
    .transform((value) => value.toUpperCase().replace(/[\s-]/g, ""))
    .refine((value) => REGISTRATION_PATTERN.test(value), "Enter a valid registration number, e.g. MH12AB1234"),
  vehicleTypeId: z.number({ message: "Choose a cab class" }).int().positive("Choose a cab class"),
  driverId: z.preprocess(emptyToNull, z.number().int().positive().nullable()).optional(),
  make: nullableText(100, "Make"),
  model: nullableText(100, "Model"),
  manufactureYear: z
    .preprocess(
      emptyToNull,
      z
        .number({ message: "Year must be a number" })
        .int("Year must be a whole number")
        .min(1980, "Year must be 1980 or later")
        .max(new Date().getFullYear() + 1, "Year cannot be in the future")
        .nullable()
    )
    .optional(),
  color: nullableText(50, "Colour"),
  seatingCapacity: z
    .number({ message: "Seating capacity must be a number" })
    .int("Seating capacity must be a whole number")
    .min(1, "A cab seats at least one passenger")
    .max(60, "Seating capacity must be 60 or fewer")
    .optional(),
  fuelType: z.nativeEnum(FuelTypeEnum).optional(),
  insuranceExpiry: nullableDate("Insurance expiry"),
  fitnessExpiry: nullableDate("Fitness expiry"),
  permitExpiry: nullableDate("Permit expiry"),
  pucExpiry: nullableDate("PUC expiry"),
  odometerKm: z
    .preprocess(emptyToNull, z.number({ message: "Odometer must be a number" }).int().min(0, "Odometer cannot be negative").max(9999999).nullable())
    .optional(),
  imageUrl: nullableText(1000, "Image URL"),
  status: z.nativeEnum(VehicleStatusEnum).optional(),
  notes: nullableText(2000, "Notes"),
});

export const vehicleFields = vehicleShape;

export const VehicleValidator = z.object({
  body: vehicleShape,
});

export const UpdateVehicleValidator = z.object({
  body: vehicleShape.partial(),
});

/**
 * A driver's own cab. Built from the admin shape minus the fields that are not theirs to
 * set: the driver (always the caller), the status, the paper expiries and internal notes.
 */
export const DriverVehicleValidator = z.object({
  body: vehicleShape.pick({
    registrationNumber: true,
    vehicleTypeId: true,
    make: true,
    model: true,
    manufactureYear: true,
    color: true,
    seatingCapacity: true,
    fuelType: true,
    imageUrl: true,
  }),
});

export const UpdateDriverVehicleValidator = z.object({
  body: DriverVehicleValidator.shape.body.partial(),
});
