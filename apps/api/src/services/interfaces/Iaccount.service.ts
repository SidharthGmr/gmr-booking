
import { Role } from "@prisma/client";


import { UpdatePasswordModel, UserDto, ResetPasswordTokenModel, CreateUserModel, RegisterCustomerModel, RegisterDriverModel } from '@cms/types';

export interface IAccountService {
  recordLogin(userId: string, ipAddress?: string | null): Promise<UserDto | null>;
  signup(data: CreateUserModel, role: Role): Promise<UserDto>;
  /** A signed-in user changing their own password; the current one is required. */
  changePassword(userId: string, data: UpdatePasswordModel): Promise<void>;
  /** Public rider sign-up. The role is the method's, never the request's. */
  registerCustomer(data: RegisterCustomerModel): Promise<UserDto>;
  /** Public driver sign-up: account and `Driver` record together, pending verification. */
  registerDriver(data: RegisterDriverModel): Promise<UserDto>;

  registerFleetOwner(data: RegisterCustomerModel): Promise<UserDto>;
  create(data: CreateUserModel): Promise<UserDto>;
  logout(userId: string): Promise<UserDto | null>;
  updateToken(userId: string, token: string): Promise<UserDto | null>;
  updateEmailVerification(userId: string): Promise<UserDto>;
  sendVerificationOtp(userId: string): Promise<UserDto>;
  updateEmailStatus(email: string): Promise<UserDto | null>;
  resetPassword(userId: string, data: ResetPasswordTokenModel): Promise<UserDto>;
  convertToDto(user: UserDto, includePassword: boolean, includeToken: boolean, includeRefreshToken: boolean, includeVerificationToken: boolean): UserDto;
}
