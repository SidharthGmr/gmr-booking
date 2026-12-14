import {
  AuthResponseDto,
  ChangePasswordDto,
  CurrentUserDto,
  LoginDto,
  RegisterDto,
} from '@taxi/shared';

export interface IAuthService {
  register(dto: RegisterDto): Promise<AuthResponseDto>;
  login(dto: LoginDto): Promise<AuthResponseDto>;
  me(userId: string): Promise<CurrentUserDto>;
  changePassword(userId: string, dto: ChangePasswordDto): Promise<void>;
}
