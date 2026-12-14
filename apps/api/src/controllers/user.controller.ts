import { UpdateProfileDto, UpdateUserStatusDto, UserListParams } from '@taxi/shared';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IUserService } from '../interfaces/services';
import { asyncHandler } from '../utils/async-handler';
import { sendSuccess } from '../utils/response';

@injectable()
export class UserController {
  constructor(@inject(TYPES.UserService) private readonly userService: IUserService) {}

  getProfile = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.userService.getProfile(req.user!.id));
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.userService.updateProfile(req.user!.id, req.body as UpdateProfileDto);
    sendSuccess(res, user, 'Profile updated');
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.userService.list(req.query as UserListParams));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(res, await this.userService.getById(req.params.id));
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.userService.updateStatus(
      req.user!,
      req.params.id,
      req.body as UpdateUserStatusDto,
    );
    sendSuccess(res, user, `Account ${user.status === 'BLOCKED' ? 'suspended' : 'reactivated'}`);
  });
}
