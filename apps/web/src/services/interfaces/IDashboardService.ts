import type { DashboardParams, DashboardStatsDto } from '@taxi/shared';

export default interface IDashboardService {
  getStats(params?: DashboardParams): Promise<DashboardStatsDto>;
}
