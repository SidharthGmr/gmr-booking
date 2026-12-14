import { Prisma, PrismaClient } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { ITransactionManager } from '../interfaces/common/transaction-manager.interface';

/**
 * Lets services run several repository calls atomically without knowing about Prisma.
 * Repositories accept an optional `tx` and fall back to the root client.
 */
@injectable()
export class TransactionManager implements ITransactionManager {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  run<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 10_000 });
  }
}
