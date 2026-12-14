import { ChangePasswordDto, LoginDto, RegisterDto } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IAuthService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendCreated, sendSuccess } from '../utils/response';

@injectable()
export class AuthController {
  constructor(@inject(TYPES.AuthService) private readonly authService: IAuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.authService.register(req.body as RegisterDto);
    sendCreated(res, result, 'Account created successfully');
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.authService.login(req.body as LoginDto);
    sendSuccess(res, result, 'Signed in successfully');
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.authService.me(req.user!.id));
  });

  changePassword = asyncHandler(async (req: Request, res: Response) => {
    await this.authService.changePassword(req.user!.id, req.body as ChangePasswordDto);
    sendSuccess(res, null, 'Password updated successfully');
  });

  /** JWTs are stateless; logout is a client concern. Endpoint kept for API symmetry. */
  logout = asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(res, null, 'Signed out');
  });
}
