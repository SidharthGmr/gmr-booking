// export default router;

import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { AccountController } from "../controllers/auth.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import { validate } from "../middleware/validate";
import { createUserByAdminSchema, forgotPasswordSchema, googleLoginSchema, loginSchema, refreshTokenSchema, resetPasswordSchema, signupSchema, verifyOtpSchema, verifyOtpByIdSchema, sendOtpSchema, verifyEmailTokenSchema } from "../schemas/userSchema";
import { authLimiter, refreshLimiter } from "../middleware/rateLimiter.middleware";
import authorization from "../middleware/authorization.middleware";
import { ChangePasswordValidator, RegisterCustomerValidator, RegisterDriverValidator, RegisterFleetOwnerValidator, Roles } from '@cms/types';
const accountRouter = Router();

const accountController = container.get<AccountController>(
  TYPES.AccountController
);

/**
 * @swagger
 * tags:
 *   - name: Account
 *     description: Authentication
 */

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: sunil@gmrwebteam.com
 *               password:
 *                 type: string
 *                 example: "Admin123!@#"
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Validation error 
 *       401:
 *         description: Invalid email or password
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/login", authLimiter, validate(loginSchema), asyncHandler(accountController.login));

/**
 * @swagger
 * /auth/google:
 *   post:
 *     summary: Sign in with a Google ID token
 *     description: >
 *       Verifies a Google ID token (from the web app's Google OAuth flow) and signs in
 *       the account with that email, provisioning a CUSTOMER account first when the
 *       email is new (the "Sign up with Google" path).
 *     tags: [Account]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [idToken]
 *             properties:
 *               idToken:
 *                 type: string
 *                 description: The Google-issued ID token (JWT)
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid, expired or foreign Google token
 *       403:
 *         description: The account with this email is deactivated
 */
accountRouter.post("/google", authLimiter, validate(googleLoginSchema), asyncHandler(accountController.googleLogin));

/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Create User
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: John
 *               lastName:
 *                 type: string
 *                 example: Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 example: "Admin123!@#"
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               isRegisteredByShop:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       201:
 *         description: Created
 *       401:
 *         description: Invalid email or password
 *       409:
 *         description: Email already exists
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/signup", authLimiter, validate(signupSchema), asyncHandler(accountController.signup));

/**
 * @swagger
 * /auth/register/customer:
 *   post:
 *     summary: Register as a customer
 *     tags: [Account]
 *     description: >
 *       Public rider sign-up. The role is fixed by the endpoint - a body cannot name its own.
 *       Replies with an access and refresh token alongside the account, so the app can go
 *       straight to the dashboard.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, phone, password]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *     responses:
 *       201:
 *         description: Account created and signed in
 *       400:
 *         description: Validation failed
 *       409:
 *         description: Email already registered
 *       429:
 *         description: Too many requests
 */
accountRouter.post("/register/customer", authLimiter, validate(RegisterCustomerValidator), asyncHandler(accountController.registerCustomer));

/**
 * @swagger
 * /auth/register/driver:
 *   post:
 *     summary: Register as a driver
 *     tags: [Account]
 *     description: >
 *       Creates the login and the driver record together. The account works immediately;
 *       taking bookings waits on an administrator approving the licence.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, phone, password, licenseNumber]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *               licenseNumber:
 *                 type: string
 *               licenseExpiry:
 *                 type: string
 *                 format: date
 *               city:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       201:
 *         description: Account created and signed in
 *       409:
 *         description: Email, phone or licence already registered
 */
accountRouter.post("/register/driver", authLimiter, validate(RegisterDriverValidator), asyncHandler(accountController.registerDriver));

// Fleet-owner (travel agency) sign-up. Same body as a customer; the endpoint decides the
// role, and the account stays inactive until an administrator approves it.
accountRouter.post("/register/fleet-owner", authLimiter, validate(RegisterFleetOwnerValidator), asyncHandler(accountController.registerFleetOwner));

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: The signed-in user
 *     tags: [Account]
 *     security:
 *       - bearerAuth: []
 *     description: Read from the database, not from the token's claims, so a role change takes effect at once.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Current user fetched successfully
 *       401:
 *         description: Not signed in
 */
accountRouter.get("/me", authenticateToken, asyncHandler(accountController.me));

/**
 * @swagger
 * /auth/create-user:
 *   post:
 *     summary: Create User by Admin
 *     tags: [Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               phone: { type: string }
 *               role: { type: string, enum: [SUPER_ADMIN, ADMIN, EDITOR, USER] }
 *     responses:
 *       201:
 *         description: User created successfully by admin
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not enough permissions
 *       409:
 *         description: User already exists
 */
accountRouter.post('/create-user', authenticateToken, authorization([Roles.SUPER_ADMIN, Roles.ADMIN]), validate(createUserByAdminSchema), asyncHandler(accountController.createUser));


/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout the current user
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
/**
 * @swagger
 * /auth/change-password:
 *   post:
 *     summary: Change my password
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       The current password is required even with a live session - a session proves someone
 *       is at the keyboard, not that it is the account's owner. Other sessions stay signed in;
 *       use /auth/logout-all to end them.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword, confirmPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *               confirmPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed
 *       401:
 *         description: The current password is not correct
 */
accountRouter.post(
  "/change-password",
  authenticateToken,
  authLimiter,
  validate(ChangePasswordValidator),
  asyncHandler(accountController.changePassword)
);

accountRouter.post("/logout", authenticateToken, asyncHandler(accountController.logout));

/**
 * @swagger
 * /auth/logout-all:
 *   post:
 *     summary: Revoke every active session for the current user
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All sessions revoked
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
accountRouter.post("/logout-all", authenticateToken, asyncHandler(accountController.logoutAll));

/**
 * @swagger
 * /auth/refresh-token:
 *   post:
 *     summary: Exchange a refresh token for a new access/refresh pair
 *     description: >
 *       Public endpoint — it is called precisely when the access token has expired,
 *       so it must not require an Authorization header. The refresh token is
 *       single-use: presenting an already-rotated one revokes the whole session.
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 example: "refresh-token-value"
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Invalid, expired or already-used refresh token
 *       500:
 *         description: Server error
 */
accountRouter.post("/refresh-token", refreshLimiter, validate(refreshTokenSchema), asyncHandler(accountController.refreshToken));

// The web client historically called the camelCase path; keep it working.
accountRouter.post("/refreshToken", refreshLimiter, validate(refreshTokenSchema), asyncHandler(accountController.refreshToken));

/**
 * @swagger
 * /auth/sessions:
 *   get:
 *     summary: List the current user's active sessions
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessions fetched successfully
 *       401:
 *         description: Unauthorized
 */
accountRouter.get("/sessions", authenticateToken, asyncHandler(accountController.listSessions));

/**
 * @swagger
 * /auth/sessions/{sessionId}:
 *   delete:
 *     summary: Revoke one of the current user's sessions
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: sessionId
 *         schema:
 *           type: string
 *         required: true
 *         description: Session id returned by GET /auth/sessions
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Session revoked successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Session not found
 */
accountRouter.delete("/sessions/:sessionId", authenticateToken, asyncHandler(accountController.revokeSession));


/**
 * @swagger
 * /auth/otp/send:
 *   post:
 *     summary: Send OTP (by email/userId in body, or from JWT token)
 *     tags: [Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/otp/send", authLimiter, validate(sendOtpSchema), asyncHandler(accountController.sendVerificationOtp));

/**
 * @swagger
 * /auth/verify-otp:
 *   post:
 *     summary: Verify OTP
 *     tags: [Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - otp
 *             oneOf:
 *               - required: [email]
 *               - required: [userId]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email
 *               userId:
 *                 type: string
 *                 description: User ID
 *               otp:
 *                 type: string
 *                 example: "7452"
 *                 description: OTP received on email
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *       400:
 *         description: Invalid OTP or expired OTP
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/verify-otp", authLimiter, validate(verifyOtpSchema), asyncHandler(accountController.otpVerify));

/**
 * @swagger
 * /auth/verify-token:
 *   post:
 *     tags: [Account]
 *     summary: Verify a user's email using the signup token
*     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token 
 *             properties:
 *               token:
 *                 type: string
 *                 description: The token issued to the user at signup 
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       401:
 *         description: Invalid or expired verification token
 *       404:
 *         description: User not found
 */
accountRouter.post("/verify-token", authLimiter, validate(verifyEmailTokenSchema), asyncHandler(accountController.verifyToken));


/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request a password reset link by email
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: If the email exists, a password reset link has been sent
 *       400:
 *         description: Validation error
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), asyncHandler(accountController.forgotPassword));


/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password using the emailed reset token
 *     tags: [Account]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - newPassword
 *               - confirmPassword
 *             properties:
 *               token:
 *                 type: string
 *                 description: The reset token from the emailed reset link
 *               newPassword:
 *                 type: string
 *                 example: "NewStrong@123"
 *               confirmPassword:
 *                 type: string
 *                 example: "NewStrong@123"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Password mismatch or validation error
 *       401:
 *         description: Invalid or expired reset token
 *       404:
 *         description: User not found
 *       429:
 *         description: Too many requests
 *       500:
 *         description: Server error
 */
accountRouter.post("/reset-password", authLimiter, validate(resetPasswordSchema), asyncHandler(accountController.resetPassword));



export default accountRouter;
