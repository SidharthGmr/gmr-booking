import type {
  DriverListParams,
  DriverStatsDto,
  IDriver,
  PaginatedData,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerifyDriverDto,
} from '@taxi/shared';

export default interface IDriverService {
  getMe(): Promise<IDriver>;
  updateMe(dto: UpdateDriverProfileDto): Promise<IDriver>;
  updateAvailability(dto: UpdateAvailabilityDto): Promise<IDriver>;
  getStats(): Promise<DriverStatsDto>;
  list(params: DriverListParams): Promise<PaginatedData<IDriver>>;
  getById(id: string): Promise<IDriver>;
  verify(id: string, dto: VerifyDriverDto): Promise<IDriver>;
}
