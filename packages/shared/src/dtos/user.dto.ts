import { UserStatus } from '../enums';

export interface UpdateProfileDto {
  name?: string;
  phone?: string;
}

export interface UpdateUserStatusDto {
  status: UserStatus;
}
