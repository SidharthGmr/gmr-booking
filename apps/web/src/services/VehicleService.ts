import type {
  ApiResponse,
  CreateVehicleDto,
  IVehicle,
  PaginatedData,
  UpdateVehicleDto,
  VehicleListParams,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IHttpService from './interfaces/IHttpService';
import type IVehicleService from './interfaces/IVehicleService';

@injectable()
export default class VehicleService implements IVehicleService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async listMine(): Promise<IVehicle[]> {
    const { data } = await this.httpService.call().get<ApiResponse<IVehicle[]>>('/vehicles/mine');
    return data.data;
  }

  async create(dto: CreateVehicleDto): Promise<IVehicle> {
    const { data } = await this.httpService.call().post<ApiResponse<IVehicle>>('/vehicles', dto);
    return data.data;
  }

  async update(id: string, dto: UpdateVehicleDto): Promise<IVehicle> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IVehicle>>(`/vehicles/${id}`, dto);
    return data.data;
  }

  async activate(id: string): Promise<IVehicle> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IVehicle>>(`/vehicles/${id}/activate`);
    return data.data;
  }

  async remove(id: string): Promise<null> {
    const { data } = await this.httpService
      .call()
      .delete<ApiResponse<null>>(`/vehicles/${id}`);
    return data.data;
  }

  async list(params: VehicleListParams): Promise<PaginatedData<IVehicle>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IVehicle>>>('/vehicles', { params: cleanParams(params) });
    return data.data;
  }
}
