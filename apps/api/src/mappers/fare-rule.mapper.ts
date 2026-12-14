import { FareRule } from '@prisma/client';
import { IFareRule } from '@taxi/shared';
import { toIso, toNumber } from '../utils/serialize';

export const toFareRuleModel = (rule: FareRule): IFareRule => ({
  id: rule.id,
  name: rule.name,
  baseFare: toNumber(rule.baseFare),
  perKmRate: toNumber(rule.perKmRate),
  minimumFare: toNumber(rule.minimumFare),
  isActive: rule.isActive,
  createdAt: toIso(rule.createdAt),
  updatedAt: toIso(rule.updatedAt),
});
