import { AdminAlert, Prisma, PrismaClient } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { DbClient } from '../database/prisma';
import { IAdminAlertRepository } from '../interfaces/repositories';

@injectable()
export class AdminAlertRepository implements IAdminAlertRepository {
  constructor(@inject(TYPES.PrismaClient) private readonly prisma: PrismaClient) {}

  findRecent(unreadOnly: boolean, limit: number): Promise<AdminAlert[]> {
    return this.prisma.adminAlert.findMany({
      where: unreadOnly ? { readAt: null } : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  countUnread(): Promise<number> {
    return this.prisma.adminAlert.count({ where: { readAt: null } });
  }

  create(data: Prisma.AdminAlertUncheckedCreateInput, tx?: DbClient): Promise<AdminAlert> {
    return (tx ?? this.prisma).adminAlert.create({ data });
  }

  markRead(id: string): Promise<AdminAlert> {
    return this.prisma.adminAlert.update({ where: { id }, data: { readAt: new Date() } });
  }

  async markAllRead(): Promise<number> {
    const { count } = await this.prisma.adminAlert.updateMany({
      where: { readAt: null },
      data: { readAt: new Date() },
    });
    return count;
  }

  async markReadForBooking(fleetBookingId: string, tx?: DbClient): Promise<void> {
    await (tx ?? this.prisma).adminAlert.updateMany({
      where: { fleetBookingId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
