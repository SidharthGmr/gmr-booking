import { Prisma } from '@prisma/client';

export interface ITransactionManager {
  run<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>;
}
