
import { users } from "@prisma/client";
import bcrypt from "bcryptjs";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";




import IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { createUserName, generateUserGUID } from "../utils/authHelpers.service";
import { generateOtp } from "../utils/otp.util";
import { IAccountService } from "./interfaces/Iaccount.service";
import { INotificationService } from "./interfaces/Inotification.service";
import { getOtpExpiryDate } from "../utils/timeExpiry.util";
import { toUserDto, userProfileInclude } from "../repository/user-profile.mapper";
import { UpdatePasswordModel, Role, UserDto, ResetPasswordTokenModel, CreateUserModel, Roles, RegisterCustomerModel, RegisterDriverModel } from '@cms/types';
import { Role as PrismaRole } from '@prisma/client';
import ConflictError from '../exceptions/conflict-error';
import UnauthorizedError from '../exceptions/unauthorized-error';
import { SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION } from '../config';
@injectable()
export class AccountService implements IAccountService {
  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.INotificationService) private notificationService: INotificationService,
  ) { }


  async recordLogin(userId: string, ipAddress?: string | null): Promise<UserDto | null> {
    const user = await this.unitOfWork.Account.recordLogin(userId, ipAddress);
    if (!user) {
      return null;
    }

    return user;
  }

  async signup(data: CreateUserModel, role: Role) {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const { otp } = generateOtp();

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const user = await transactionClient.users.create({
        data: {
          userId: generateUserGUID().toString(),
          name: `${data.firstName} ${data.lastName}`,
          phone: data.phone || null,
          email: data.email,
          password: hashedPassword,
          emailVerificationToken: otp,
          emailVerificationExpires: getOtpExpiryDate(10),
          // Login refuses an unverified account, so leaving these false unconditionally
          // creates accounts nobody can sign in to wherever no mail provider is configured.
          // The flag defaults to off; set REQUIRE_EMAIL_VERIFICATION=true to restore the gate.
          isActive: !SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION,
          isEmailVerified: !SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION,
          isPhoneVerified: false,
          role,
          UserProfile: {
            create: {
              name: `${data.firstName} ${data.lastName}`,
              userName: createUserName(`${data.firstName}`, `${data.lastName}`),
            },
          },
        },
        include: userProfileInclude,
      });

      return this.convertToDto(toUserDto(user));
    });

    // Fired only after the transaction has committed, and never awaited: a failed notification
    // must not roll back or slow down the registration it reports.
    void this.notificationService.notifyUserRegistered({
      userId: created.userId,
      name: created.name ?? '',
      email: created.email ?? '',
      role: String(created.role ?? role),
      phone: created.phone ?? '',
    });

    return created;
  }

  /**
   * Self-registration for a rider.
   *
   * The role is a parameter of the method, never of the request: a public form that could
   * name its own role is how a sign-up page becomes an admin account factory.
   *
   * The account is usable immediately unless `SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION`
   * is on. That is a deliberate configuration choice, not an oversight: login refuses an
   * unverified account, so with no mail provider configured a verification-gated sign-up
   * would create accounts nobody could ever sign in to.
   */
  async registerCustomer(data: RegisterCustomerModel): Promise<UserDto> {
    return this.registerSelfServiceUser(data, PrismaRole.CUSTOMER);
  }

  /**
   * Self-registration for a fleet owner - a travel agency's seat on the Own Fleet module.
   *
   * The account is created but never activates itself: not at sign-up, whatever the
   * email-verification policy says, and not on verifying the email either (see
   * updateEmailStatus). The role opens every car, driver and booking of the fleet, so
   * the gap between "has an account" and "may sign in" is closed by an administrator
   * on the users screen, the way a driver waits for the licence check.
   */
  async registerFleetOwner(data: RegisterCustomerModel): Promise<UserDto> {
    const created = await this.registerSelfServiceUser(data, PrismaRole.FLEET_OWNER, async (transactionClient, userId) => {
      // Whatever REQUIRE_EMAIL_VERIFICATION says, this account does not activate itself.
      await transactionClient.users.update({ where: { userId }, data: { isActive: false } });
    });
    // The helper built its DTO from the row as first created, before the update above ran.
    // Return the truth, or the caller reads isActive=true and issues tokens to an account
    // that is supposed to be waiting at the door.
    return { ...created, isActive: false };
  }

  /**
   * Self-registration for a driver.
   *
   * Creates the login and the `Driver` record together, in one transaction - a driver
   * account with no driver record behind it could sign in and then find nothing to do, and
   * a driver record with no account is a dispatch-only row the back office never asked for.
   *
   * The record is born `PENDING`: having an account is not the same as being cleared to
   * carry passengers, and only an admin can close that gap.
   */
  async registerDriver(data: RegisterDriverModel): Promise<UserDto> {
    // Licence (and, for a Google sign-up, phone) may be absent at sign-up: the
    // driver adds them from the portal, and the record stays PENDING until then.
    const licenseNumber = data.licenseNumber?.trim().toUpperCase() || null;
    const phone = data.phone?.trim() || null;

    // Checked before the transaction so the caller gets "that licence is already
    // registered" rather than a unique-constraint violation mapped to a generic 400.
    const [licenseTaken, phoneTaken] = await Promise.all([
      licenseNumber ? this.unitOfWork.Driver.licenseExists(licenseNumber) : Promise.resolve(false),
      phone ? this.unitOfWork.Driver.phoneExists(phone) : Promise.resolve(false),
    ]);
    if (licenseTaken) throw new ConflictError('That driving licence is already registered');
    if (phoneTaken) throw new ConflictError('That phone number is already registered to a driver');

    return this.registerSelfServiceUser(data, PrismaRole.DRIVER, async (transactionClient, userId) => {
      await transactionClient.driver.create({
        data: {
          userId,
          name: data.name.trim(),
          phone,
          email: data.email.trim().toLowerCase(),
          licenseNumber,
          licenseExpiry: data.licenseExpiry ? new Date(data.licenseExpiry) : null,
          city: data.city ?? null,
          address: data.address ?? null,
          joinedAt: new Date(),
          status: 'OFF_DUTY',
          verificationStatus: 'PENDING',
          createdById: userId,
          // Created with the driver so no later read has to cope with its absence.
          availability: { create: { isOnline: false, isAvailable: true } },
        },
      });
    });
  }

  /**
   * The shared body of both self-registrations: one user row, one profile, and whatever
   * else the role needs, inside a single transaction.
   */
  private async registerSelfServiceUser(
    data: RegisterCustomerModel,
    role: PrismaRole,
    andAlso?: (transactionClient: Parameters<Parameters<IUnitOfWork['transaction']>[0]>[0], userId: string) => Promise<void>,
  ): Promise<UserDto> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const { otp } = generateOtp();
    const verified = !SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION;
    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const userId = generateUserGUID().toString();

      const user = await transactionClient.users.create({
        data: {
          userId,
          name,
          phone: data.phone.trim(),
          email,
          password: hashedPassword,
          emailVerificationToken: otp,
          emailVerificationExpires: getOtpExpiryDate(10),
          isActive: verified,
          isEmailVerified: verified,
          isPhoneVerified: false,
          role,
          UserProfile: {
            create: {
              name,
              // Uniqueness is on `userName`, so the handle carries the account's own id
              // rather than risking a clash between two riders with the same name.
              userName: `${createUserName(name, '')}-${userId.slice(0, 8)}`,
            },
          },
        },
        include: userProfileInclude,
      });

      if (andAlso) await andAlso(transactionClient, userId);

      return this.convertToDto(toUserDto(user));
    });

    void this.notificationService.notifyUserRegistered({
      userId: created.userId,
      name: created.name ?? '',
      email: created.email ?? '',
      role: String(created.role ?? role),
      phone: created.phone ?? '',
    });

    return created;
  }

  async create(data: CreateUserModel) {
    const hashedPassword = await bcrypt.hash(`${data.password}`, 10);
    const { otp } = generateOtp();

    const created = await this.unitOfWork.transaction(async (transactionClient) => {
      const user = await transactionClient.users.create({
        data: {
          userId: generateUserGUID().toString(),
          name: `${data.firstName} ${data.lastName}`,
          phone: data.phone || null,
          email: data.email,
          password: hashedPassword,
          emailVerificationToken: otp,
          emailVerificationExpires: getOtpExpiryDate(10),
          isActive: false,
          isEmailVerified: false,
          isPhoneVerified: false,
          role: data.role || Roles.USER,
          UserProfile: {
            create: {
              name: `${data.firstName} ${data.lastName}`,
              userName: createUserName(`${data.firstName}`, `${data.lastName}`),
            },
          },
        },
        include: userProfileInclude,
      });

      return this.convertToDto(toUserDto(user));
    });

    // Same as signup: the site's admins hear about the new account once it exists, and a
    // failed notification cannot undo the account.
    void this.notificationService.notifyUserRegistered({
      userId: created.userId,
      name: created.name ?? '',
      email: created.email ?? '',
      role: String(created.role ?? data.role ?? Roles.USER),
      phone: created.phone ?? '',
    });

    return created;
  }


  async logout(userId: string): Promise<UserDto | null> {
    const user = await this.unitOfWork.Account.logout(userId);
    if (!user) {
      return null;
    }
    return user;
  }

  async updateToken(userId: string, token: string): Promise<UserDto | null> {
    const user = await this.unitOfWork.Account.updateToken(userId, token);
    if (!user) {
      return null;
    }
    return user;
  }

  async updateEmailVerification(userId: string): Promise<UserDto> {
    const { otp } = generateOtp();
    const otpExpiresAt = getOtpExpiryDate(10);

    return this.unitOfWork.transaction(async (transactionClient) => {
      const user = await transactionClient.users.update({
        where: { userId },
        data: {
          isActive: true,
          emailVerificationToken: otp,
          emailVerificationExpires: otpExpiresAt,
        },
        include: userProfileInclude,
      });

      return this.convertToDto(toUserDto(user));
    });
  }

  async sendVerificationOtp(userId: string): Promise<UserDto> {
    const { otp } = generateOtp();
    const otpExpiresAt = getOtpExpiryDate(10);

    return this.unitOfWork.transaction(async (transactionClient) => {
      const user = await transactionClient.users.update({
        where: { userId },
        data: {
          emailVerificationToken: otp,
          emailVerificationExpires: otpExpiresAt,
        },
        include: userProfileInclude,
      });

      return this.convertToDto(toUserDto(user));
    });
  }

  async updateEmailStatus(email: string): Promise<UserDto> {
    return this.unitOfWork.transaction(async (transactionClient) => {
      // A verified email is identity, not clearance. Every self-service role activates on
      // it; the fleet owner does not, because that seat opens the whole fleet, and only an
      // administrator grants it (the same reading as registerFleetOwner).
      const existing = await transactionClient.users.findUnique({ where: { email }, select: { role: true, isActive: true } });
      const user = await transactionClient.users.update({
        where: { email },
        data: {
          isEmailVerified: true,
          isActive: existing?.role === PrismaRole.FLEET_OWNER ? existing.isActive : true,
          emailVerificationToken: null,
          emailVerificationExpires: null,
        },
        include: userProfileInclude,
      });
      return this.convertToDto(toUserDto(user));
    });
  }

  async getUserById(userId: string): Promise<UserDto | null> {
    const user = await this.unitOfWork.User.findById(userId);
    if (!user) {
      return null;
    }
    return user;
  }

  /**
   * A signed-in user changing their own password.
   *
   * The current password is demanded even though the caller holds a session: a session
   * proves someone is at the keyboard, not that it is the account's owner. The failure
   * message does not distinguish "wrong password" from anything else an attacker could
   * enumerate, and other sessions stay valid - changing a password is routine hygiene,
   * not an incident response; `logout-all` exists for that.
   */
  async changePassword(userId: string, data: UpdatePasswordModel): Promise<void> {
    const existingUser = await this.unitOfWork.User.findById(userId);
    if (!existingUser || !existingUser.password) {
      throw new UnauthorizedError('Your session is no longer valid. Sign in again.');
    }

    const matches = await bcrypt.compare(data.currentPassword, existingUser.password);
    if (!matches) {
      throw new UnauthorizedError('The current password is not correct.');
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);
    await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.users.update({ where: { userId }, data: { password: hashedPassword } })
    );
  }

  async resetPassword(userId: string, data: ResetPasswordTokenModel): Promise<UserDto> {

    if (data.newPassword !== data.confirmPassword) {
      throw new Error("New password and confirm password do not match.");
    }

    const existingUser = await this.unitOfWork.User.findById(userId);

    if (!existingUser) {
      throw new Error("User account was not found.");
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);

    // Clear the reset token so the link can only be used once.
    return this.unitOfWork.transaction(async (transactionClient) => {
      const updatedUser = await transactionClient.users.update({
        where: { userId },
        data: {
          password: hashedPassword,
          token: null,
          tokenUpdated: false,
        },
        include: userProfileInclude,
      });

      return this.convertToDto(toUserDto(updatedUser));
    });
  }

  async getUserOtp(userId: string): Promise<UserDto | null> {
    const user = await this.unitOfWork.User.findById(userId);
    if (!user) {
      return null;
    }
    return this.convertToDto(user, false, false, false, true);
  }

  convertToDto(user: UserDto, includePassword = false, includeToken = false, includeRefreshToken = false, includeVerificationToken = false): UserDto {
    return {
      id: user.id,
      userId: user.userId,
      // The web client reads `usersId`; it is the same value as `userId`.
      usersId: user.userId,
      name: user.name,
      userName: user.userName,
      email: user.email,
      phone: user.phone ?? null,
      password: includePassword ? user.password : null,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      loginAttempts: user.loginAttempts,
      lastLoginAt: user.lastLoginAt ?? null,
      lastLoginIP: user.lastLoginIP ?? null,
      emailVerificationToken: includeVerificationToken ? user.emailVerificationToken ?? null : null,
      emailVerificationExpires: includeVerificationToken ? user.emailVerificationExpires ?? null : null,
      profileImageUrl: user.profileImageUrl ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt ?? null,
      status: user.status,
      // token: includeToken ? user.token ?? null : null,
      // tokenUpdated: user.tokenUpdated,
      // refreshToken: includeRefreshToken ? user.refreshToken ?? null : null,
    };
  }

}

export default AccountService;
