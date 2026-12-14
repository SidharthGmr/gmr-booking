import { AdminAlertListParams, IAdminAlert, IAdminAlertFeed } from '@taxi/shared';
import { inject, injectable } from 'inversify';
import { TYPES } from '../container/types';
import { IAdminAlertRepository } from '../interfaces/repositories';
import { IAdminAlertService } from '../interfaces/services';
import { toAdminAlertModel } from '../mappers/fleet.mapper';

@injectable()
export class AdminAlertService implements IAdminAlertService {
  constructor(@inject(TYPES.AdminAlertRepository) private readonly alerts: IAdminAlertRepository) {}

  async list(params: AdminAlertListParams): Promise<IAdminAlertFeed> {
    const [items, unreadCount] = await Promise.all([
      this.alerts.findRecent(params.unreadOnly ?? false, params.limit ?? 20),
      this.alerts.countUnread(),
    ]);
    return { items: items.map(toAdminAlertModel), unreadCount };
  }

  async markRead(id: string): Promise<IAdminAlert> {
    return toAdminAlertModel(await this.alerts.markRead(id));
  }

  markAllRead(): Promise<number> {
    return this.alerts.markAllRead();
  }
}
