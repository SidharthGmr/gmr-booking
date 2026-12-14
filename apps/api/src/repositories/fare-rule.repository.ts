import { FareRule, Prisma, PrismaClient } from '@prisma/client';
import { FareRuleListParams } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IFareRuleRepository } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class FareRuleRepository implements IFareRuleRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findById(id: string): Promise<FareRule | null> {
    return this.prisma.fareRule.findUnique({ where: { id } });
  }

  findActive(): Promise<FareRule | null> {
    return this.prisma.fareRule.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findMany(params: FareRuleListParams): Promise<FindManyResult<FareRule>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.FareRuleWhereInput = {
      isActive: params.isActive,
      ...(params.search && { name: { contains: params.search, mode: 'insensitive' } }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.fareRule.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { createdAt: params.sortOrder ?? 'desc' }],
        skip,
        take,
      }),
      this.prisma.fareRule.count({ where }),
    ]);
    return { items, total };
  }

  create(data: Prisma.FareRuleCreateInput, tx?: DbClient): Promise<FareRule> {
    return (tx ?? this.prisma).fareRule.create({ data });
  }

  update(id: string, data: Prisma.FareRuleUpdateInput, tx?: DbClient): Promise<FareRule> {
    return (tx ?? this.prisma).fareRule.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.fareRule.delete({ where: { id } });
  }

  async deactivateAll(tx?: DbClient): Promise<void> {
    await (tx ?? this.prisma).fareRule.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
  }
}
