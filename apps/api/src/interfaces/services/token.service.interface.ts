import {
  JwtPayloadDto,
} from '@taxi/shared';

export interface ITokenService {
  sign(payload: JwtPayloadDto): string;
  verify(token: string): JwtPayloadDto;
  readonly expiresIn: string;
}
