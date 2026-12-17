import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IVehicleService from './interfaces/IVehicleService';
import {
  CreateVehicleModel,
  CustomResponse as Response,
  ListResponseDto,
  UpdateVehicleModel,
  VehicleDto,
  VehicleFilterParams,
  VehicleListItemDto,
  VehicleOptionDto,
} from '@cms/types';

@injectable()
export default class VehicleService implements IVehicleService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreateVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().post<VehicleDto, AxiosResponse<Response<VehicleDto>>>('/vehicles', model);
  }

  getAll(params?: VehicleFilterParams): Promise<AxiosResponse<Response<ListResponseDto<VehicleListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<VehicleListItemDto>, AxiosResponse<Response<ListResponseDto<VehicleListItemDto>>>>('/vehicles', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().get<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/vehicles/${id}`);
  }

  getOptions(): Promise<AxiosResponse<Response<VehicleOptionDto[]>>> {
    return this.httpService.call().get<VehicleOptionDto[], AxiosResponse<Response<VehicleOptionDto[]>>>('/vehicles/options');
  }

  update(id: number | string, model: UpdateVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().put<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/vehicles/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<VehicleDto>>> {
    return this.httpService.call().delete<VehicleDto, AxiosResponse<Response<VehicleDto>>>(`/vehicles/${id}`);
  }
}
