import {
  DashboardParams,
  DashboardStatsDto,
} from '@taxi/shared';

export interface IDashboardService {
  getStats(params: DashboardParams): Promise<DashboardStatsDto>;
}
