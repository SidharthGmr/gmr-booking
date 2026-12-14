import type {
  ApiResponse,
  DriverListParams,
  DriverStatsDto,
  IDriver,
  PaginatedData,
  UpdateAvailabilityDto,
  UpdateDriverProfileDto,
  VerifyDriverDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IDriverService from './interfaces/IDriverService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class DriverService implements IDriverService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async getMe(): Promise<IDriver> {
    const { data } = await this.httpService.call().get<ApiResponse<IDriver>>('/drivers/me');
    return data.data;
  }

  async updateMe(dto: UpdateDriverProfileDto): Promise<IDriver> {
    const { data } = await this.httpService.call().patch<ApiResponse<IDriver>>('/drivers/me', dto);
    return data.data;
  }

  async updateAvailability(dto: UpdateAvailabilityDto): Promise<IDriver> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IDriver>>('/drivers/me/availability', dto);
    return data.data;
  }

  async getStats(): Promise<DriverStatsDto> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<DriverStatsDto>>('/drivers/me/stats');
    return data.data;
  }

  async list(params: DriverListParams): Promise<PaginatedData<IDriver>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IDriver>>>('/drivers', { params: cleanParams(params) });
    return data.data;
  }

  async getById(id: string): Promise<IDriver> {
    const { data } = await this.httpService.call().get<ApiResponse<IDriver>>(`/drivers/${id}`);
    return data.data;
  }

  async verify(id: string, dto: VerifyDriverDto): Promise<IDriver> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IDriver>>(`/drivers/${id}/verification`, dto);
    return data.data;
  }
}
