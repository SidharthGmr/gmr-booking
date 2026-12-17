import { z } from "zod";
import { DriverStatusEnum, VerificationStatusEnum } from "../enum/fleet.enum";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

const nullableText = (max: number, label: string) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable()).optional();

/**
 * Indian mobile numbers with an optional country code, which is what the dispatcher types.
 * Kept deliberately loose on separators so a pasted number is not rejected for a space.
 */
const PHONE_PATTERN = /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$/;

/** A date arrives as an ISO string from the form and as a Date from a server-side caller. */
const nullableDate = (label: string) =>
  z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: `${label} is not a valid date` });

const driverShape = z.object({
  name: z.string().trim().min(1, "A driver name is required").max(150, "Name must be 150 characters or fewer"),
  phone: z
    .string()
    .trim()
    .min(1, "A phone number is required")
    .max(20, "Phone number must be 20 characters or fewer")
    .regex(PHONE_PATTERN, "Enter a valid 10-digit mobile number"),
  email: z.preprocess(emptyToNull, z.string().trim().email("Enter a valid email address").max(255).nullable()).optional(),
  licenseNumber: z
    .string()
    .trim()
    .min(1, "A licence number is required")
    .max(50, "Licence number must be 50 characters or fewer")
    .toUpperCase(),
  licenseExpiry: nullableDate("Licence expiry"),
  photoUrl: nullableText(1000, "Photo URL"),
  dateOfBirth: nullableDate("Date of birth"),
  address: nullableText(500, "Address"),
  city: nullableText(100, "City"),
  state: nullableText(100, "State"),
  pincode: z.preprocess(emptyToNull, z.string().trim().regex(/^\d{4,10}$/, "Enter a valid pincode").nullable()).optional(),
  joinedAt: nullableDate("Joining date"),
  status: z.nativeEnum(DriverStatusEnum).optional(),
  notes: nullableText(2000, "Notes"),
});

export const driverFields = driverShape;

export const DriverValidator = z.object({
  body: driverShape,
});

export const UpdateDriverValidator = z.object({
  body: driverShape.partial(),
});

/**
 * What a driver may send about themselves.
 *
 * `status`, `verificationStatus` and the counters are left out on purpose - a shape that
 * accepted them would let a driver approve their own licence or award themselves trips.
 */
export const UpdateDriverProfileValidator = z.object({
  body: driverShape.omit({ status: true, notes: true, joinedAt: true }).partial(),
});

/** An administrator's verdict. */
export const DriverVerificationValidator = z.object({
  body: z.object({
    verificationStatus: z.nativeEnum(VerificationStatusEnum, { message: "Choose approved, rejected or pending" }),
    verificationNotes: nullableText(1000, "Verification notes"),
  }),
});

/** The driver's own online switch. */
export const UpdateDriverAvailabilityValidator = z.object({
  body: z.object({
    isOnline: z.boolean({ message: "isOnline must be true or false" }),
  }),
});
