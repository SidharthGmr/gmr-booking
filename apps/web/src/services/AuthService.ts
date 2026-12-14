import type {
  ApiResponse,
  AuthResponseDto,
  ChangePasswordDto,
  CurrentUserDto,
  LoginDto,
  RegisterDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IAuthService from './interfaces/IAuthService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class AuthService implements IAuthService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const { data } = await this.httpService
      .externalCall()
      .post<ApiResponse<AuthResponseDto>>('/auth/register', dto);
    return data.data;
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const { data } = await this.httpService
      .externalCall()
      .post<ApiResponse<AuthResponseDto>>('/auth/login', dto);
    return data.data;
  }

  async me(): Promise<CurrentUserDto> {
    const { data } = await this.httpService.call().get<ApiResponse<CurrentUserDto>>('/auth/me');
    return data.data;
  }

  async changePassword(dto: ChangePasswordDto): Promise<null> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<null>>('/auth/change-password', dto);
    return data.data;
  }

  async logout(): Promise<null> {
    const { data } = await this.httpService.call().post<ApiResponse<null>>('/auth/logout');
    return data.data;
  }
}
