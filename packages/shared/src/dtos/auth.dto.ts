import { UserRole } from '../enums';
import { IDriver } from '../models/driver.model';
import { IUser } from '../models/user.model';

/** Roles that can self-register. Admins are provisioned via seed / by another admin. */
export type RegistrableRole =
  | typeof UserRole.CUSTOMER
  | typeof UserRole.DRIVER
  | typeof UserRole.AGENT;

export interface RegisterDto {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: RegistrableRole;
  /** Required when role = DRIVER. */
  licenseNumber?: string;
  /** ISO date (YYYY-MM-DD). */
  licenseExpiry?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponseDto {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: IUser;
}

export interface CurrentUserDto {
  user: IUser;
  /** Present only for drivers. */
  driver: IDriver | null;
}

export interface JwtPayloadDto {
  sub: string;
  role: UserRole;
  email: string;
}
