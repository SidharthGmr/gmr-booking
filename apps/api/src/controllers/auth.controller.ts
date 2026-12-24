import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';
import logger from '../utils/logger';
import { container } from '../config/ioc.config';
import { MISSING_USER_ID } from '../constants/responses';
import { TYPES } from '../config/ioc.types';
import {
  UpdatePasswordModel,
  ADMIN_ROLES,
  CreateUserModel,
  CustomResponse,
  LoginModel,
  LoginResponseDto,
  RegisterCustomerModel,
  RegisterDriverModel,
  ResetPasswordTokenModel,
  Role,
  Roles,
  SessionContext,
  UserDto,
  UserSessionDto,
  refreshTokenResponseDto,
} from '@cms/types';
import ForbiddenError from '../exceptions/forbidden-error';
import CustomError from '../exceptions/custom-error';
import env from '../config/env';

import IUnitOfService from '../services/interfaces/iunitof.service';
import { isExpired } from '../utils/timeExpiry.util';
import { nowISO } from '../utils/authHelpers.service';
import { dispatchEmailAsync } from '../utils/email/emailDispatcher.util';
import { clientIpAddress } from '../utils/token.util';

/** OTP comparison must not leak how many leading digits matched. */
const constantTimeEquals = (expected: string, presented: string): boolean => {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(presented, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

/** Audit fields recorded against the session the request opens. */
const sessionContext = (req: Request): SessionContext => ({
  ipAddress: clientIpAddress(req.headers['x-forwarded-for'], req.ip),
  userAgent: req.headers['user-agent'] ?? null,
});

/**
 * The login/refresh payloads must never leak the password hash or a pending
 * OTP, and the tokens they do carry come from the freshly issued session
 * rather than from a column on `users`.
 */
const toAuthUser = (user: UserDto, token: string, refreshToken: string): UserDto => ({
  ...user,
  password: null,
  emailVerificationToken: null,
  emailVerificationExpires: null,
  token,
  refreshToken,
});

export class AccountController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {
    this.unitOfService = unitOfService;
  }

  login = async (req: Request, res: Response): Promise<Response<CustomResponse<LoginResponseDto>>> => {
    const model = req.body as LoginModel;

    if (!model.email || !model.password) {
      throw new CustomError('Email and password are required', 400);
    }
    const loggedInUser = await this.unitOfService.User.getByEmail(model.email);

    if (!loggedInUser) {
      throw new CustomError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(model.password, loggedInUser.password || '');

    if (!isPasswordValid) {
      throw new CustomError('Invalid email or password', 401);
    }

    if (!loggedInUser.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before login',
        data: null,
      });
    }

    if (!loggedInUser.isActive) {
      return res.status(403).json({
        success: false,
        // A fleet owner who just signed up is waiting, not banned - say which it is.
        message:
          loggedInUser.role === Roles.FLEET_OWNER
            ? 'Your agency account is awaiting administrator approval.'
            : 'Your account has been deactivated. Please contact an administrator.',
        data: null,
      });
    }

    // One UserSession row per login, so signing in on a second device no longer
    // evicts the first and either can be revoked on its own.
    const context = sessionContext(req);
    const { accessToken, refreshToken } = await this.unitOfService.UserSession.issue(
      {
        id: loggedInUser.id,
        userId: loggedInUser.userId,
        name: loggedInUser.name,
        email: loggedInUser.email,
        role: loggedInUser.role,
      },
      context
    );

    const user = await this.unitOfService.Account.recordLogin(loggedInUser.userId, context.ipAddress);

    if (!user) {
      throw new CustomError('Login processing failed', 500);
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token: accessToken,
        refreshToken,
        user: toAuthUser(user, accessToken, refreshToken),
      },
    });
  };

  /**
   * Sign in with a Google ID token (from NextAuth's Google provider).
   *
   * Google already proved the user controls the email, so this maps that proof
   * onto the account with that email and issues the same session pair as
   * /auth/login. An unknown email provisions a fresh CUSTOMER account (the
   * "Sign up with Google" path) — never a back-office role: those are minted
   * by an admin, exactly as with form sign-up.
   */
  googleLogin = async (req: Request, res: Response): Promise<Response<CustomResponse<LoginResponseDto>>> => {
    const { idToken, role, allowCreate } = req.body as { idToken: string; role?: 'customer' | 'driver' | 'fleet'; allowCreate?: boolean };

    if (!env.GOOGLE_CLIENT_ID) {
      throw new CustomError('Google sign-in is not configured on this server', 503);
    }

    // tokeninfo validates the signature and expiry; aud/iss/email_verified are
    // checked here because those are about *our* app, not token integrity.
    const tokenInfoResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!tokenInfoResponse.ok) {
      throw new CustomError('Invalid or expired Google token', 401);
    }

    const payload = (await tokenInfoResponse.json()) as { aud?: string; iss?: string; email?: string; email_verified?: string; name?: string };

    if (payload.aud !== env.GOOGLE_CLIENT_ID) {
      throw new CustomError('Google token was issued for a different application', 401);
    }
    if (payload.iss !== 'https://accounts.google.com' && payload.iss !== 'accounts.google.com') {
      throw new CustomError('Invalid Google token issuer', 401);
    }
    if (!payload.email || payload.email_verified !== 'true') {
      throw new CustomError('Your Google account email is not verified', 403);
    }

    let loggedInUser = await this.unitOfService.User.getByEmail(payload.email);

    // An email we have never seen, on a flow that only asked to sign in. Creating
    // the account is what the person must authorize first, so refuse and say why
    // instead of writing a row they never agreed to. `errorCode` is what the web
    // app matches on; the message is for a human if it ever surfaces raw.
    if (!loggedInUser && !allowCreate) {
      return res.status(404).json({
        success: false,
        errorCode: 'GOOGLE_ACCOUNT_NOT_FOUND',
        message: 'No account exists for that Google address yet.',
        data: null,
      });
    }

    // Unknown email: this is a "Sign up with Google" — provision a self-service
    // account on the spot (driver or fleet owner when the sign-up page asked for it,
    // customer otherwise; the schema refuses any other role, and a fleet account is
    // born inactive, so the forged-cookie ceiling stays where it was). The password is
    // random and never disclosed, so the only ways into the account are Google
    // itself or an explicit password reset. A Google driver starts with no phone
    // or licence: they add those from the portal, and stay PENDING until verified.
    if (!loggedInUser) {
      const registration = {
        name: payload.name?.trim() || payload.email.split('@')[0] || payload.email,
        email: payload.email,
        phone: '',
        password: crypto.randomBytes(32).toString('base64url'),
      };
      if (role === 'driver') {
        await this.unitOfService.Account.registerDriver(registration);
      } else if (role === 'fleet') {
        // Created waiting, exactly like the form sign-up: the round-trip ends at the
        // "awaiting administrator approval" gate below, not in a signed-in session.
        await this.unitOfService.Account.registerFleetOwner(registration);
      } else {
        await this.unitOfService.Account.registerCustomer(registration);
      }
      loggedInUser = await this.unitOfService.User.getByEmail(payload.email);
      if (!loggedInUser) {
        throw new CustomError('Account creation failed', 500);
      }

      // Only a brand-new account gets the welcome email - a returning Google
      // sign-in is a login, not a registration.
      void this.sendWelcomeEmail(loggedInUser);
    }

    // Google vouches for the email, so a pending email-verification state is
    // settled here rather than blocking the login. This runs before the
    // isActive gate because verification is what activates a fresh account.
    if (!loggedInUser.isEmailVerified) {
      const verified = await this.unitOfService.Account.updateEmailStatus(loggedInUser.email);
      if (verified) loggedInUser = { ...loggedInUser, isEmailVerified: verified.isEmailVerified, isActive: verified.isActive };
    }

    if (!loggedInUser.isActive) {
      return res.status(403).json({
        success: false,
        // A fleet owner who just signed up is waiting, not banned - say which it is.
        message:
          loggedInUser.role === Roles.FLEET_OWNER
            ? 'Your agency account is awaiting administrator approval.'
            : 'Your account has been deactivated. Please contact an administrator.',
        data: null,
      });
    }

    const context = sessionContext(req);
    const { accessToken, refreshToken } = await this.unitOfService.UserSession.issue(
      {
        id: loggedInUser.id,
        userId: loggedInUser.userId,
        name: loggedInUser.name,
        email: loggedInUser.email,
        role: loggedInUser.role,
      },
      context
    );

    const user = await this.unitOfService.Account.recordLogin(loggedInUser.userId, context.ipAddress);
    if (!user) {
      throw new CustomError('Login processing failed', 500);
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token: accessToken,
        refreshToken,
        user: toAuthUser(user, accessToken, refreshToken),
      },
    });
  };

  signup = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto>>> => {
    const data = req.body as CreateUserModel;
    let response: CustomResponse<UserDto>;

    const user = await this.unitOfService.User.getByEmail(data.email);

    if (user) {
      throw new CustomError('User already exists', 409);
    }

    // CUSTOMER, never ADMIN. A public, unauthenticated endpoint that mints administrators
    // is a privilege-escalation hole, not a convenience: back-office accounts are created
    // by an existing admin through /auth/create-user, or by the seed.
    const newUser = await this.unitOfService.Account.signup(data, Roles.CUSTOMER);

    if (!newUser) {
      throw new CustomError('User creation failed', 400);
    }

    const tokenPayload = {
      id: newUser.id,
      userId: newUser.userId,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    };

    const token = jwt.sign(tokenPayload, config.jwt.secret, {
      expiresIn: config.jwt.emailVerifyExpires as any, // long-lived: this is an email verification link, not an access token
      algorithm: 'HS256',
      audience: config.jwt.audience,
      issuer: config.jwt.issuer,
    });

    const signupTokenUpdted = await this.unitOfService.Account.updateToken(newUser.userId, token);
    const otpUser = await this.unitOfService.User.getUserOtp(newUser.userId);

    if (!signupTokenUpdted || !otpUser) {
      throw new CustomError('Failed to fetch details', 400);
    }

    // `html` beats `templateName` in the dispatcher, so the old shape here mailed the raw URL
    // as the entire body and the template never rendered. The link now travels as template data.
    const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    // Email clients need absolute image URLs; the light logo cut reads on the navy masthead.
    const siteUrl = (env.APP_PUBLIC_URL || config.jwt.issuer || '').replace(/\/$/, '');
    const expiresIn = String(config.jwt.emailVerifyExpires).replace(
      /^(\d+)([smhd])$/,
      (_, n, u) => `${n} ${({ s: 'second', m: 'minute', h: 'hour', d: 'day' } as Record<string, string>)[u]}${n === '1' ? '' : 's'}`
    );

    dispatchEmailAsync({
      userId: signupTokenUpdted.userId,
      to: signupTokenUpdted.email,
      subject: `Verify your email · ${env.APP_NAME}`,
      templateName: 'verify-email',
      templateData: {
        appName: env.APP_NAME,
        name: esc(newUser.name || 'there'),
        email: esc(signupTokenUpdted.email),
        verifyUrl: `${process.env.JWT_ISSUER}/verify-email?token=${token}`,
        siteUrl: siteUrl,
        expiresIn,
        year: String(new Date().getFullYear()),
      },
    });

    // dispatchEmailAsync({
    //   to: otpUser.email,
    //   subject: `Your ${env.APP_NAME} verification code`,
    //   templateName: 'otp',
    //   templateData: {
    //     FirstName: otpUser.name || otpUser.userName || 'there',
    //     PlatformName: process.env.NEXT_PUBLIC_APP_NAME,
    //     OTP_CODE: otpUser.emailVerificationToken,
    //     OtpExpiryMinutes: otpUser.emailVerificationExpires,
    //     LoginLink: `${process.env.NEXT_PUBLIC_MAIN_DOMAIN_URL}/login`,
    //     Year: String(new Date().getFullYear()),
    //   },
    // });

    response = {
      success: true,
      message: 'User created successfully',
      data: newUser,
    };
    return res.status(201).json(response);
  };

  /**
   * Rider sign-up.
   *
   * Replies with the login tokens as well as the account, so the app can go straight to
   * the dashboard instead of bouncing the user through a second round trip to /auth/login
   * with the password they just typed.
   */
  registerCustomer = async (req: Request, res: Response): Promise<Response<CustomResponse<LoginResponseDto | UserDto>>> => {
    const data = req.body as RegisterCustomerModel;

    if (await this.unitOfService.User.getByEmail(data.email)) {
      throw new CustomError('An account with that email already exists', 409);
    }

    const newUser = await this.unitOfService.Account.registerCustomer(data);
    return this.respondToRegistration(req, res, newUser, 'Welcome aboard - your account is ready');
  };

  /** Driver sign-up. The account works at once; taking bookings waits on verification. */
  registerDriver = async (req: Request, res: Response): Promise<Response<CustomResponse<LoginResponseDto | UserDto>>> => {
    const data = req.body as RegisterDriverModel;

    if (await this.unitOfService.User.getByEmail(data.email)) {
      throw new CustomError('An account with that email already exists', 409);
    }

    const newUser = await this.unitOfService.Account.registerDriver(data);
    return this.respondToRegistration(req, res, newUser, 'Account created. An administrator will review your licence before you can take rides.');
  };

  /** Fleet-owner (travel agency) sign-up: the account exists at once, signing in waits for an administrator. */
  registerFleetOwner = async (req: Request, res: Response): Promise<Response<CustomResponse<LoginResponseDto | UserDto>>> => {
    const data = req.body as RegisterCustomerModel;

    if (await this.unitOfService.User.getByEmail(data.email)) {
      throw new CustomError('An account with that email already exists', 409);
    }

    const newUser = await this.unitOfService.Account.registerFleetOwner(data);
    return this.respondToRegistration(req, res, newUser, 'Account created. An administrator will approve your agency account before you can sign in.');
  };

  /**
   * The welcome email every self-service sign-up gets (form or Google). Fire-and-forget
   * like the admin notification: a mail failure must never fail or slow the sign-up,
   * and the dispatcher already logs its own errors.
   */
  private sendWelcomeEmail = async (user: UserDto): Promise<void> => {
    try {
      const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const siteUrl = (env.APP_PUBLIC_URL || config.jwt.issuer || '').replace(/\/$/, '');

      // The welcome email's button is the verification link, so it is minted and stored the
      // same way the dedicated verification email does it - the stored token is what
      // /verify-email checks, so passing a signed token the account does not hold would
      // produce a button that always fails.
      const token = jwt.sign({ id: user.id, userId: user.userId, name: user.name, email: user.email, role: user.role }, config.jwt.secret, {
        expiresIn: config.jwt.emailVerifyExpires as any, // long-lived: a verification link, not an access token
        algorithm: 'HS256',
        audience: config.jwt.audience,
        issuer: config.jwt.issuer,
      });
      await this.unitOfService.Account.updateToken(user.userId, token);

      void dispatchEmailAsync({
        userId: user.userId,
        to: user.email,
        subject: `Welcome to ${env.APP_NAME}`,
        templateName: 'welcome',
        templateData: {
          Name: esc(user.name || 'there'),
          VerifyLink: `${siteUrl}/verify-email?token=${token}`,
          SupportEmail: env.ADMIN_NOTIFY_EMAIL || process.env.BREVO_SENDER_EMAIL || '',
        },
      });
    } catch (error) {
      // Fire-and-forget: the account already exists and the caller must not be affected.
      logger.error('welcome email failed', { userId: user.userId, error: (error as Error)?.message });
    }
  };

  /**
   * Signs a freshly registered account in, unless the install requires email verification
   * first - in which case there is nothing to sign in with yet and only the account comes
   * back.
   */
  private respondToRegistration = async (req: Request, res: Response, newUser: UserDto, message: string) => {
    if (!newUser.isActive || !newUser.isEmailVerified) {
      return res.status(201).json({ success: true, message: 'Account created. Please verify your email before signing in.', data: newUser });
    }

    void this.sendWelcomeEmail(newUser);

    const context = sessionContext(req);
    const { accessToken, refreshToken } = await this.unitOfService.UserSession.issue(
      { id: newUser.id, userId: newUser.userId, name: newUser.name, email: newUser.email, role: newUser.role },
      context
    );
    await this.unitOfService.Account.recordLogin(newUser.userId, context.ipAddress);

    return res.status(201).json({
      success: true,
      message,
      data: { token: accessToken, refreshToken, user: toAuthUser(newUser, accessToken, refreshToken) },
    });
  };

  /**
   * Who the bearer token belongs to, read from the database rather than from the token's
   * own claims - a role changed since the token was issued must take effect now, not when
   * it expires.
   */
  me = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto>>> => {
    const userId = req.user?.userId;
    if (!userId) throw new CustomError('Unauthorized', 401);

    const user = await this.unitOfService.User.getUserById(userId);
    if (!user) throw new CustomError('User not found', 404);

    return res.status(200).json({
      success: true,
      message: 'Current user fetched successfully',
      data: this.unitOfService.Account.convertToDto(user, false, false, false, false),
    });
  };

  createUser = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto>>> => {
    const data = req.body as CreateUserModel & { role?: Role };

    const user = await this.unitOfService.User.getByEmail(data.email);
    if (user) {
      throw new CustomError('User already exists', 409);
    }
 
    if (data.role && ADMIN_ROLES.includes(data.role) && req.user?.role !== Roles.SUPER_ADMIN) {
      throw new ForbiddenError('Only a super admin can create an administrator account');
    }

    const newUser = await this.unitOfService.Account.create(data);

    if (!newUser) {
      throw new CustomError('User creation failed', 400);
    }

    const response: CustomResponse<UserDto> = {
      success: true,
      message: 'User created successfully by admin',
      data: newUser,
    };
    return res.status(201).json(response);
  };

  /** A signed-in user changing their own password. The current one is required. */
  changePassword = async (req: Request, res: Response): Promise<Response<CustomResponse<null>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    await this.unitOfService.Account.changePassword(userId, req.body as UpdatePasswordModel);
    return res.status(200).json({ success: true, message: 'Your password has been changed', data: null });
  };

  logout = async (req: Request, res: Response): Promise<Response<CustomResponse<null>>> => {
    const userId = req.user?.userId;
    const sessionId = req.user?.sessionId;

    if (!userId) {
      throw new CustomError('User ID is required', 400);
    }

    // Only the session this request came in on is closed — other devices stay signed in.
    if (sessionId) {
      await this.unitOfService.UserSession.revoke(sessionId);
    }

    // Clears the legacy `users.token`/`users.refreshToken` columns.
    await this.unitOfService.Account.logout(userId);

    const response: CustomResponse<null> = {
      success: true,
      message: 'Logout successful',
      data: null,
    };

    return res.status(200).json(response);
  };

  logoutAll = async (req: Request, res: Response): Promise<Response<CustomResponse<{ revoked: number }>>> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new CustomError('User ID is required', 400);
    }

    const revoked = await this.unitOfService.UserSession.revokeAllForUser(userId);
    await this.unitOfService.Account.logout(userId);

    return res.status(200).json({
      success: true,
      message: `Signed out of ${revoked} session(s)`,
      data: { revoked },
    });
  };

  refreshToken = async (req: Request, res: Response): Promise<Response<CustomResponse<refreshTokenResponseDto>>> => {
    const { token: presentedToken } = req.body as { token: string };

    if (!presentedToken) {
      throw new CustomError('Token is required', 400);
    }

    // Rotation, session lookup and reuse detection all live in the session service.
    const rotated = await this.unitOfService.UserSession.rotate(presentedToken, sessionContext(req));

    const response: CustomResponse<refreshTokenResponseDto> = {
      success: true,
      message: 'Token refreshed successfully',
      data: {
        newToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
      },
    };
    return res.status(200).json(response);
  };

  listSessions = async (req: Request, res: Response): Promise<Response<CustomResponse<UserSessionDto[]>>> => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new CustomError('User ID is required', 400);
    }

    const sessions = await this.unitOfService.UserSession.listActive(userId, req.user?.sessionId);

    return res.status(200).json({
      success: true,
      message: 'Sessions fetched successfully',
      data: sessions,
    });
  };

  revokeSession = async (req: Request, res: Response): Promise<Response<CustomResponse<null>>> => {
    const userId = req.user?.userId;
    const sessionId = String(req.params.sessionId || '');

    if (!userId) {
      throw new CustomError('User ID is required', 400);
    }

    if (!sessionId) {
      throw new CustomError('Session id is required', 400);
    }

    const revoked = await this.unitOfService.UserSession.revokeForUser(userId, sessionId);

    if (!revoked) {
      throw new CustomError('Session not found', 404);
    }

    return res.status(200).json({
      success: true,
      message: 'Session revoked successfully',
      data: null,
    });
  };

  sendVerificationOtp = async (req: Request, res: Response) => {
    const { email } = req.body as { email: string };

    const userByEmail = await this.unitOfService.User.getByEmail(email);
    if (!userByEmail) {
      throw new CustomError('User not found', 404);
    }

    const user = await this.unitOfService.Account.sendVerificationOtp(userByEmail.userId);

    const siteUrl = (env.APP_PUBLIC_URL || config.jwt.issuer || '').replace(/\/$/, '');

    dispatchEmailAsync({
      to: user.email,
      subject: `Your ${env.APP_NAME} verification code`,
      templateName: 'otp',
      templateData: {
        FirstName: user.name || user.userName || 'there',
        PlatformName: env.APP_NAME,
        OTP_CODE: user.emailVerificationToken,
        OtpExpiryMinutes: user.emailVerificationExpires,
        LoginLink: `${siteUrl}/login`,
        Year: String(new Date().getFullYear()),
      },
    });

    const response: CustomResponse<UserDto> = {
      success: true,
      message: 'OTP sent successfully',
      data: user,
    };
    return res.status(200).json(response);
  };

  otpVerify = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto>>> => {
    const { otp, email } = req.body as { otp: string; email?: string };
    const userId = req.body.userId || req.params.userId;

    if (!otp) {
      throw new CustomError('OTP is required', 400);
    }

    let user: UserDto | null = null;
    if (userId) {
      user = await this.unitOfService.User.getUserById(userId);
    } else if (email) {
      user = await this.unitOfService.User.getByEmail(email);
    }

    if (!user) {
      throw new CustomError('User not found', 404);
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: false,
        message: 'User already verified',
        data: user,
      });
    }

    if (!user.emailVerificationToken || !user.emailVerificationExpires) {
      return res.status(400).json({
        success: false,
        message: 'OTP not generated or already used. Please resend OTP',
        data: null,
      });
    }

    if (isExpired(new Date(user.emailVerificationExpires), 1)) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please resend OTP',
        data: null,
      });
    }

    if (!constantTimeEquals(user.emailVerificationToken, otp)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP',
        data: null,
      });
    }

    const updatedUser = await this.unitOfService.Account.updateEmailStatus(user.email);

    if (!updatedUser) {
      throw new CustomError('Failed to verify email', 500);
    }

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      data: updatedUser,
    });
  };

  verifyToken = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto>>> => {
    const { token } = req.body as { token: string };

    // Validate the token: it must be a valid JWT. The userId is read from its payload.
    let decoded: jwt.JwtPayload;
    try {
      decoded = jwt.verify(token, config.jwt.secret, {
        algorithms: ['HS256'],
        audience: config.jwt.audience || undefined,
        issuer: config.jwt.issuer || undefined,
      }) as jwt.JwtPayload;
    } catch {
      throw new CustomError('Invalid or expired verification token', 401);
    }

    const userId = decoded.userId as string | undefined;
    if (!userId) {
      throw new CustomError('Invalid verification token', 401);
    }

    const user = await this.unitOfService.User.getUserById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: 'Email already verified',
        data: user,
      });
    }

    // Ensure the token matches the one issued to this user at signup.
    if (user.token !== token) {
      throw new CustomError('Invalid verification token', 401);
    }

    const updatedUser = await this.unitOfService.Account.updateEmailStatus(user.email);
    if (!updatedUser) {
      throw new CustomError('Failed to verify email', 500);
    }

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: updatedUser,
    });
  };

  forgotPassword = async (req: Request, res: Response): Promise<Response<CustomResponse<null>>> => {
    const { email } = req.body;

    if (!email) {
      throw new CustomError('Email is required', 400);
    }

    const existingUser = await this.unitOfService.User.getByEmail(email);

    // Always respond the same way whether or not the account exists, so the
    // endpoint can't be used to probe which emails are registered.
    if (existingUser) {
      const tokenPayload = {
        id: existingUser.id,
        userId: existingUser.userId,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      };

      const token = jwt.sign(tokenPayload, config.jwt.secret, {
        expiresIn: config.jwt.passwordResetExpires as any, // short-lived: this is a reset link, not an access token
        algorithm: 'HS256',
        audience: config.jwt.audience,
        issuer: config.jwt.issuer,
      });

      const updatedUser = await this.unitOfService.Account.updateToken(existingUser.userId, token);

      if (updatedUser) {
        // `html` beats `templateName` in the dispatcher, so the old shape here mailed the raw URL
        // as the entire body and the template never rendered. The link now travels as template data.
        const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        // Email clients need absolute image URLs; the light logo cut reads on the navy masthead.
        const siteUrl = (env.APP_PUBLIC_URL || config.jwt.issuer || '').replace(/\/$/, '');
        const expiresIn = String(config.jwt.passwordResetExpires).replace(
          /^(\d+)([smhd])$/,
          (_, n, u) => `${n} ${({ s: 'second', m: 'minute', h: 'hour', d: 'day' } as Record<string, string>)[u]}${n === '1' ? '' : 's'}`
        );

        dispatchEmailAsync({
          userId: updatedUser.userId,
          to: updatedUser.email,
          subject: `Reset your password · ${env.APP_NAME}`,
          templateName: 'reset-password',
          templateData: {
            appName: env.APP_NAME,
            name: esc(updatedUser.name || 'there'),
            resetUrl: `${siteUrl}/reset-password?token=${token}`,
            siteUrl: siteUrl,
            expiresIn,
            year: String(new Date().getFullYear()),
          },
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'If the email exists, a password reset link has been sent.',
      data: null,
    });
  };

  resetPassword = async (req: Request, res: Response): Promise<Response<CustomResponse<UserDto | null>>> => {
    const data = req.body as ResetPasswordTokenModel;

    if (!data.token) {
      throw new CustomError('Token is required', 400);
    }

    if (!data.newPassword || !data.confirmPassword) {
      throw new CustomError('New password and confirm password are required', 400);
    }

    if (data.newPassword !== data.confirmPassword) {
      throw new CustomError('Password and confirm password do not match', 400);
    }

    // Validate the reset token: it must be a valid JWT. The userId is read from
    // its payload, mirroring the signup email-verification flow.
    let decoded: jwt.JwtPayload;
    try {
      decoded = jwt.verify(data.token, config.jwt.secret, {
        algorithms: ['HS256'],
        audience: config.jwt.audience || undefined,
        issuer: config.jwt.issuer || undefined,
      }) as jwt.JwtPayload;
    } catch {
      throw new CustomError('Invalid or expired reset token', 401);
    }

    const userId = decoded.userId as string | undefined;
    if (!userId) {
      throw new CustomError('Invalid reset token', 401);
    }

    const user = await this.unitOfService.User.getUserById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Ensure the token matches the one issued to this user at forgot-password.
    if (user.token !== data.token) {
      throw new CustomError('Invalid or expired reset token', 401);
    }

    const updatedUser = await this.unitOfService.Account.resetPassword(user.userId, data);

    if (!updatedUser) {
      throw new CustomError('Password reset failed', 500);
    }

    // A reset usually means the old credential can no longer be trusted, so every
    // existing session (and the refresh tokens inside them) dies with it.
    await this.unitOfService.UserSession.revokeAllForUser(user.userId);

    const response: CustomResponse<UserDto> = {
      success: true,
      message: 'Password reset successfully',
      data: updatedUser,
    };
    return res.status(200).json(response);
  };
}
