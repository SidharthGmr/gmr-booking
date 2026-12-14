import { Payment, Prisma, PrismaClient } from '@prisma/client';
import { PaymentListParams, PaymentStatus } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { paymentInclude, PaymentWithRelations } from '../database/prisma.includes';
import { FindManyResult } from '../interfaces/common/paginated.interface';
import { IPaymentRepository, PaymentScope } from '../interfaces/repositories';
import { toPageQuery } from '../utils/pagination';

@injectable()
export class PaymentRepository implements IPaymentRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  create(data: Prisma.PaymentUncheckedCreateInput, tx?: DbClient): Promise<Payment> {
    return (tx ?? this.prisma).payment.create({ data });
  }

  findById(id: string): Promise<PaymentWithRelations | null> {
    return this.prisma.payment.findUnique({ where: { id }, include: paymentInclude });
  }

  update(id: string, data: Prisma.PaymentUpdateInput): Promise<PaymentWithRelations> {
    return this.prisma.payment.update({ where: { id }, data, include: paymentInclude });
  }

  async findMany(
    params: PaymentListParams,
    scope: PaymentScope = {},
  ): Promise<FindManyResult<PaymentWithRelations>> {
    const { skip, take } = toPageQuery(params);
    const where: Prisma.PaymentWhereInput = {
      status: params.status,
      method: params.method,
      booking: {
        customerId: scope.customerId,
        driverId: scope.driverId,
        ...(params.search && {
          OR: [
            { bookingNumber: { contains: params.search, mode: 'insensitive' } },
            { customer: { name: { contains: params.search, mode: 'insensitive' } } },
          ],
        }),
      },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: { createdAt: params.sortOrder ?? 'desc' },
        skip,
        take,
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items, total };
  }

  async sumPendingForDriver(driverId: string): Promise<number> {
    const result = await this.prisma.payment.aggregate({
      where: { status: PaymentStatus.PENDING, booking: { driverId } },
      _sum: { amount: true },
    });
    return Number(result._sum.amount ?? 0);
  }
}
