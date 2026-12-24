import { z } from "zod";

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address."),
    password: z.string().min(1, "Password is required."),
  }),
});

export const signupSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1, "First name is required."),
    lastName: z.string().trim().min(1, "Last name is required."),
    email: z.string().email("Invalid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
      .regex(/[0-9]/, "Password must contain at least one number.")
      .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character."),
    phone: z.string().optional(),
  }),
});

export const googleLoginSchema = z.object({
  body: z.object({
    idToken: z.string().min(1, "Google ID token is required."),
    // Which self-service account to provision when the email is new. Only the two
    // public sign-up roles are accepted: an admin role in this enum would turn the
    // Google button into an administrator factory.
    role: z.enum(["customer", "driver", "fleet"]).optional(),
    // Whether this sign-in may create an account for an email we have never seen.
    // Absent or false means "sign me in": an unknown email is refused instead of
    // quietly provisioned, so the browser can ask the person first. Only the
    // sign-up flow sends true, after they have chosen rider or driver.
    allowCreate: z.boolean().optional(),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    token: z.string().min(1, "Refresh token is required."),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address."),
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address.").optional(),
    userId: z.string().optional(),
    otp: z.string().min(4, "OTP is required.").max(8),
  }).refine(data => data.email || data.userId, {
    message: "Either email or userId must be provided",
  }),
});

export const verifyOtpByIdSchema = z.object({
  body: z.object({
    otp: z.string().min(4, "OTP is required.").max(8),
  }),
});

export const verifyEmailTokenSchema = z.object({
  body: z.object({
    token: z.string().min(1, "Token is required."),
  }),
});

export const sendOtpSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address."),
  }),
});

export const resetPasswordSchema = z.object({
  body: z
    .object({
      token: z.string().min(1, "Token is required."),
      newPassword: z
        .string()
        .min(8, "Password must be at least 8 characters.")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
        .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
        .regex(/[0-9]/, "Password must contain at least one number.")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character."),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: "Confirm password does not match.",
      path: ["confirmPassword"],
    }),
});


// Rule for User Creation by Admin
export const createUserByAdminSchema = z.object({
  body: z.object({
    firstName: z.string().min(3, "Name must be at least 3 characters"),
    lastName: z.string().min(3, "Name must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    isRegisteredByShop: z.boolean().optional(),
    phone: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .or(z.literal(""))
      .optional(),
    role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "USER", "FLEET_OWNER"]).or(z.literal("")).optional(),
  }),
});



// // Rule for Update
export const updateSchema = z.object({
  body: z.object({
    firstName: z.string().min(3, "Name must be at least 3 characters"),
    lastName: z.string().min(3, "Name must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10).optional(),
    isRegisteredByShop: z.boolean().optional(),
  }),
});

// Rule for Active-status toggle (super admin)
export const updateActiveStatusSchema = z.object({
  body: z.object({
    isActive: z.boolean({ error: "isActive must be a boolean" }),
  }),
});

// Rule for Role Update
export const updateRoleSchema = z.object({
  body: z.object({
    role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "USER", "FLEET_OWNER"], {
      error: "Role must be one of: SUPER_ADMIN, ADMIN, EDITOR, USER, FLEET_OWNER",
    }),
  }),
});

// A super admin setting a password types it twice on the screen; the API needs only the
// final value, hashes it, and never stores or logs the clear text. CUSTOMER and DRIVER
// are deliberately absent from updateRoleSchema: those roles carry rows of their own
// (driver records, ride history) that a dropdown must not silently detach.
export const adminSetPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password must be 128 characters or fewer"),
  }),
});

// Rule for Super Admin Update (role/status by email, userId, or phone)
export const superAdminUpdateRoleSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").optional(),
    userId: z.string().optional(),
    phone: z.string().optional(),
    role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "USER"], {
      error: "Role must be one of: SUPER_ADMIN, ADMIN, EDITOR, USER",
    }).optional(),
    status: z.enum(["Published", "Draft", "Trash"], {
      error: "Status must be one of: Published, Draft, Trash",
    }).optional(),
  }).refine(data => data.email || data.userId || data.phone, {
    message: "At least one of email, userId, or phone must be provided",
  }).refine(data => data.role || data.status, {
    message: "At least one of role or status must be provided",
  }),
});

// Rule for Profile Update
export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(3, "Name must be at least 3 characters").optional(),
    phone: z.string().min(10, "Phone number must be at least 10 digits").or(z.literal("")).optional(),
    userName: z.string().optional(),
    profileImageUrl: z.string().url("Invalid URL").or(z.literal("")).optional(),
    dateOfBirth: z.string().or(z.date()).optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    pincode: z.string().optional(),
    bio: z.string().optional(),
  }),
});
