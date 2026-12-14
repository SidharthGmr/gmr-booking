import type { ApiResponse, DashboardParams, DashboardStatsDto } from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IDashboardService from './interfaces/IDashboardService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class DashboardService implements IDashboardService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async getStats(params: DashboardParams = {}): Promise<DashboardStatsDto> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<DashboardStatsDto>>('/dashboard/stats', { params: cleanParams(params) });
    return data.data;
  }
}
