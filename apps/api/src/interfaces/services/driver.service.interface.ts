import {
  DriverListParams,
  DriverStatsDto,
  IDriver,
  PaginatedData,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerifyDriverDto,
} from '@taxi/shared';
import { DriverWithRelations } from '../../database/prisma.includes';

export interface IDriverService {
  /** Internal helper for other services: resolves the driver row for a DRIVER user. */
  getEntityByUserId(userId: string): Promise<DriverWithRelations>;
  getMyProfile(userId: string): Promise<IDriver>;
  updateMyProfile(userId: string, dto: UpdateDriverProfileDto): Promise<IDriver>;
  updateAvailability(userId: string, dto: UpdateAvailabilityDto): Promise<IDriver>;
  getMyStats(userId: string): Promise<DriverStatsDto>;
  list(params: DriverListParams): Promise<PaginatedData<IDriver>>;
  getById(id: string): Promise<IDriver>;
  verify(id: string, dto: VerifyDriverDto): Promise<IDriver>;
}
