import type {
  ApiResponse,
  IUser,
  PaginatedData,
  UpdateProfileDto,
  UpdateUserStatusDto,
  UserListParams,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IHttpService from './interfaces/IHttpService';
import type IUserService from './interfaces/IUserService';

@injectable()
export default class UserService implements IUserService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async getProfile(): Promise<IUser> {
    const { data } = await this.httpService.call().get<ApiResponse<IUser>>('/users/me');
    return data.data;
  }

  async updateProfile(dto: UpdateProfileDto): Promise<IUser> {
    const { data } = await this.httpService.call().patch<ApiResponse<IUser>>('/users/me', dto);
    return data.data;
  }

  async list(params: UserListParams): Promise<PaginatedData<IUser>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IUser>>>('/users', { params: cleanParams(params) });
    return data.data;
  }

  async getById(id: string): Promise<IUser> {
    const { data } = await this.httpService.call().get<ApiResponse<IUser>>(`/users/${id}`);
    return data.data;
  }

  async updateStatus(id: string, dto: UpdateUserStatusDto): Promise<IUser> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IUser>>(`/users/${id}/status`, dto);
    return data.data;
  }
}
