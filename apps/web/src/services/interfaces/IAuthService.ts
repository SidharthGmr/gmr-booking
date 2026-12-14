import type {
  AuthResponseDto,
  ChangePasswordDto,
  CurrentUserDto,
  LoginDto,
  RegisterDto,
} from '@taxi/shared';

export default interface IAuthService {
  register(dto: RegisterDto): Promise<AuthResponseDto>;
  login(dto: LoginDto): Promise<AuthResponseDto>;
  me(): Promise<CurrentUserDto>;
  changePassword(dto: ChangePasswordDto): Promise<null>;
  logout(): Promise<null>;
}
