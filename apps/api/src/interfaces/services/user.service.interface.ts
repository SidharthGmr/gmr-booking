import {
  IUser,
  PaginatedData,
  UpdateProfileDto,
  UpdateUserStatusDto,
  UserListParams,
} from '@taxi/shared';
import { AuthUser } from '../common/auth-user.interface';

export interface IUserService {
  getProfile(userId: string): Promise<IUser>;
  updateProfile(userId: string, dto: UpdateProfileDto): Promise<IUser>;
  list(params: UserListParams): Promise<PaginatedData<IUser>>;
  getById(id: string): Promise<IUser>;
  updateStatus(actor: AuthUser, id: string, dto: UpdateUserStatusDto): Promise<IUser>;
}
