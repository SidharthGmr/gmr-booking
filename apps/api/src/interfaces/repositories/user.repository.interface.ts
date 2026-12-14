import { Prisma, User } from '@prisma/client';
import { UserListParams } from '@taxi/shared';
import { SafeUser } from '../../database/prisma.includes';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface IUserRepository {
  /** Full row including passwordHash — auth flows only. */
  findByIdWithSecret(id: string): Promise<User | null>;
  findByEmailWithSecret(email: string): Promise<User | null>;
  findById(id: string, tx?: DbClient): Promise<SafeUser | null>;
  findByEmailOrPhone(email: string, phone: string): Promise<SafeUser | null>;
  findByPhone(phone: string): Promise<SafeUser | null>;
  create(data: Prisma.UserCreateInput, tx?: DbClient): Promise<SafeUser>;
  update(id: string, data: Prisma.UserUpdateInput, tx?: DbClient): Promise<SafeUser>;
  findMany(params: UserListParams): Promise<FindManyResult<SafeUser>>;
}
