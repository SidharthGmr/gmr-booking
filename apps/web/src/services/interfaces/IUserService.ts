import type {
  IUser,
  PaginatedData,
  UpdateProfileDto,
  UpdateUserStatusDto,
  UserListParams,
} from '@taxi/shared';

export default interface IUserService {
  getProfile(): Promise<IUser>;
  updateProfile(dto: UpdateProfileDto): Promise<IUser>;
  list(params: UserListParams): Promise<PaginatedData<IUser>>;
  getById(id: string): Promise<IUser>;
  updateStatus(id: string, dto: UpdateUserStatusDto): Promise<IUser>;
}
