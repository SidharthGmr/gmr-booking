import { UserRole, UserStatus } from '@taxi/shared';
import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IUserRepository } from '../interfaces/repositories';
import { ITokenService } from '../interfaces/services';
import { AppError } from '../utils/app-error';
import { asyncHandler } from '../utils/async-handler';

@injectable()
export class AuthMiddleware {
  constructor(
    @inject(TYPES.TokenService) private readonly tokenService: ITokenService,
    @inject(TYPES.UserRepository) private readonly userRepository: IUserRepository,
  ) {}

  /** Verifies the Bearer token and re-checks the account (blocked users lose access immediately). */
  authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw AppError.unauthorized();

    const payload = this.tokenService.verify(header.slice(7).trim());
    const user = await this.userRepository.findById(payload.sub);
    if (!user) throw AppError.unauthorized('This account no longer exists');
    if (user.status === UserStatus.BLOCKED) {
      throw AppError.forbidden('Your account has been suspended. Please contact support.');
    }

    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  });
}

/** Role-based access control. Use after `authenticate`. */
export const authorize =
  (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) return next(AppError.forbidden());
    next();
  };
