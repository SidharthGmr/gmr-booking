import { UserDto } from './user.dto';

export interface LoginResponseDto {
  /** Short-lived access token; also mirrored on `user.token` for the web client. */
  token: string;
  refreshToken: string;
  user: UserDto;
}

export interface refreshTokenResponseDto {
  newToken: string;
  refreshToken: string;
}

/** What the web client gets back from `/auth/login` once the response envelope is unwrapped. */
export interface LoginDto {
  token: string | null;
  user: UserDto;
}
