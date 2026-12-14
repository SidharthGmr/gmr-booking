import {
  IUser,
  PaginatedData,
  UpdateProfileDto,
  UpdateUserStatusDto,
  UserListParams,
} from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { AuthUser } from '../interfaces/common/auth-user.interface';
import { IUserRepository } from '../interfaces/repositories';
import { IUserService } from '../interfaces/services';
import { toUserModel } from '../mappers/user.mapper';
import { AppError } from '../utils/app-error';
import { toPaginated } from '../utils/pagination';

@injectable()
export class UserService implements IUserService {
  constructor(@inject(TYPES.UserRepository) private readonly userRepository: IUserRepository) {}

  async getProfile(userId: string): Promise<IUser> {
    return this.getById(userId);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<IUser> {
    if (dto.phone) {
      const owner = await this.userRepository.findByPhone(dto.phone);
      if (owner && owner.id !== userId) {
        throw AppError.conflict('This phone number is already used by another account');
      }
    }
    const user = await this.userRepository.update(userId, { name: dto.name, phone: dto.phone });
    return toUserModel(user);
  }

  async list(params: UserListParams): Promise<PaginatedData<IUser>> {
    const result = await this.userRepository.findMany(params);
    return toPaginated(result, params, toUserModel);
  }

  async getById(id: string): Promise<IUser> {
    const user = await this.userRepository.findById(id);
    if (!user) throw AppError.notFound('User');
    return toUserModel(user);
  }

  async updateStatus(actor: AuthUser, id: string, dto: UpdateUserStatusDto): Promise<IUser> {
    if (actor.id === id) throw AppError.badRequest('You cannot change the status of your own account');
    await this.getById(id);
    const user = await this.userRepository.update(id, { status: dto.status });
    return toUserModel(user);
  }
}
