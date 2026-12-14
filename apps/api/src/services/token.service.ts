import { JwtPayloadDto, UserRole } from '@taxi/shared';
import { injectable } from 'inversify';
import jwt, { JwtPayload, SignOptions, TokenExpiredError } from 'jsonwebtoken';
import { env } from '../config/env';
import { ITokenService } from '../interfaces/services';
import { AppError } from '../utils/app-error';

@injectable()
export class TokenService implements ITokenService {
  readonly expiresIn = env.JWT_EXPIRES_IN;

  sign(payload: JwtPayloadDto): string {
    const { sub, ...claims } = payload;
    return jwt.sign(claims, env.JWT_SECRET, {
      subject: sub,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
      issuer: 'swiftcab-api',
    });
  }

  verify(token: string): JwtPayloadDto {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: 'swiftcab-api' }) as JwtPayload;
      if (!decoded.sub) throw AppError.unauthorized('Invalid token');
      return { sub: decoded.sub, role: decoded.role as UserRole, email: decoded.email as string };
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof TokenExpiredError) {
        throw AppError.unauthorized('Your session has expired. Please sign in again.');
      }
      throw AppError.unauthorized('Invalid authentication token');
    }
  }
}
