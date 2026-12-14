import { Payment, Prisma } from '@prisma/client';
import { PaymentListParams } from '@taxi/shared';
import { PaymentWithRelations } from '../../database/prisma.includes';
import { DbClient } from '../../database/prisma';
import { FindManyResult } from '../common/paginated.interface';

export interface PaymentScope {
  customerId?: string;
  driverId?: string;
}

export interface IPaymentRepository {
  create(data: Prisma.PaymentUncheckedCreateInput, tx?: DbClient): Promise<Payment>;
  findById(id: string): Promise<PaymentWithRelations | null>;
  update(id: string, data: Prisma.PaymentUpdateInput): Promise<PaymentWithRelations>;
  findMany(
    params: PaymentListParams,
    scope?: PaymentScope,
  ): Promise<FindManyResult<PaymentWithRelations>>;
  sumPendingForDriver(driverId: string): Promise<number>;
}
