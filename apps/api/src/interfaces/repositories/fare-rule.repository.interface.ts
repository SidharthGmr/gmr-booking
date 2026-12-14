import { FareRule, Prisma } from '@prisma/client';
import { FareRuleListParams } from '@taxi/shared';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface IFareRuleRepository {
  findById(id: string): Promise<FareRule | null>;
  findActive(): Promise<FareRule | null>;
  findMany(params: FareRuleListParams): Promise<FindManyResult<FareRule>>;
  create(data: Prisma.FareRuleCreateInput, tx?: DbClient): Promise<FareRule>;
  update(id: string, data: Prisma.FareRuleUpdateInput, tx?: DbClient): Promise<FareRule>;
  delete(id: string): Promise<void>;
  deactivateAll(tx?: DbClient): Promise<void>;
}
