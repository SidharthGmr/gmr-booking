import { z } from "zod";

const emptyToNull = (v: unknown) => (v === "" || v == null ? null : v);

/** Indian mobile numbers with an optional country code, loose on separators. */
const PHONE_PATTERN = /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$/;

/**
 * The same password rule the back office already enforces in `signupSchema`, restated here
 * rather than imported so the shared package stays free of API internals.
 */
const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character.");

const nullableDate = (label: string) =>
  z
    .preprocess(emptyToNull, z.union([z.string(), z.date()]).nullable())
    .optional()
    .refine((value) => value == null || !isNaN(new Date(value as string | Date).getTime()), { message: `${label} is not a valid date` });

const registerShape = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(150, "Name must be 150 characters or fewer"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(255),
  phone: z.string().trim().regex(PHONE_PATTERN, "Enter a valid 10-digit mobile number"),
  password,
  confirmPassword: z.string().optional(),
});

/** Only checked when the form sent a confirmation; the API accepts a body without one. */
const matchingPasswords = <T extends z.ZodTypeAny>(schema: T) =>
  schema.superRefine((value: any, ctx: z.RefinementCtx) => {
    if (value.confirmPassword != null && value.confirmPassword !== value.password) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match" });
    }
  });

// The fields exports carry the confirm-password match too, so a form built on them shows
// "Passwords do not match" on the field instead of re-implementing the check in the screen.
export const registerCustomerFields = matchingPasswords(registerShape);

export const RegisterCustomerValidator = z.object({ body: matchingPasswords(registerShape) });

// A fleet owner's sign-up asks for nothing a customer's does not; the difference is what
// happens afterwards - the account waits for an administrator instead of activating itself.
export const registerFleetOwnerFields = registerCustomerFields;

export const RegisterFleetOwnerValidator = z.object({ body: matchingPasswords(registerShape) });

// Licence details are no longer collected at sign-up: a driver adds them from the
// portal afterwards (a Google sign-up has none of them to give). They stay accepted
// here, optionally, so an older client or script that still sends them keeps working.
const registerDriverShape = registerShape.extend({
  licenseNumber: z
    .preprocess(emptyToNull, z.string().trim().min(4, "Enter your driving licence number").max(50, "Licence number must be 50 characters or fewer").toUpperCase().nullable())
    .optional(),
  licenseExpiry: nullableDate("Licence expiry"),
  city: z.preprocess(emptyToNull, z.string().trim().max(100).nullable()).optional(),
  address: z.preprocess(emptyToNull, z.string().trim().max(500).nullable()).optional(),
});

export const registerDriverFields = matchingPasswords(registerDriverShape);

export const RegisterDriverValidator = z.object({ body: matchingPasswords(registerDriverShape) });

/**
 * Changing a password needs the old one: possession of a live session is not proof of
 * identity on a shared machine, and the current password is the one thing a walk-up
 * attacker with an unlocked laptop does not have.
 */
export const ChangePasswordValidator = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, "Enter your current password"),
      newPassword: z
        .string()
        .min(8, "The new password must be at least 8 characters")
        .max(72, "The new password must be 72 characters or fewer")
        .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), { message: "Use at least one letter and one number" }),
      confirmPassword: z.string(),
    })
    .refine((value) => value.newPassword === value.confirmPassword, {
      message: "The two passwords do not match",
      path: ["confirmPassword"],
    })
    .refine((value) => value.newPassword !== value.currentPassword, {
      message: "The new password must be different from the current one",
      path: ["newPassword"],
    }),
});
