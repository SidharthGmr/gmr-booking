import { Prisma, PrismaClient, User } from '@prisma/client';
import { UserListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { SafeUser, safeUserSelect } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IUserRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class UserRepository implements IUserRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findByIdWithSecret(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmailWithSecret(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  findById(id: string, tx?: DbClient): Promise<SafeUser | null> {
    return (tx ?? this.prisma).user.findUnique({ where: { id }, select: safeUserSelect });
  }

  findByEmailOrPhone(email: string, phone: string): Promise<SafeUser | null> {
    return this.prisma.user.findFirst({
      where: { OR: [{ email: email.toLowerCase() }, { phone }] },
      select: safeUserSelect,
    });
  }

  findByPhone(phone: string): Promise<SafeUser | null> {
    return this.prisma.user.findUnique({ where: { phone }, select: safeUserSelect });
  }

  create(data: Prisma.UserCreateInput, tx?: DbClient): Promise<SafeUser> {
    return (tx ?? this.prisma).user.create({ data, select: safeUserSelect });
  }

  update(id: string, data: Prisma.UserUpdateInput, tx?: DbClient): Promise<SafeUser> {
    return (tx ?? this.prisma).user.update({ where: { id }, data, select: safeUserSelect });
  }

  async findMany(params: UserListParams): Promise<FindManyResult<SafeUser>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.UserWhereInput = {
      role: params.role,
      status: params.status,
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: 'insensitive' } },
          { email: { contains: params.search, mode: 'insensitive' } },
          { phone: { contains: params.search } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: safeUserSelect,
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }
}
