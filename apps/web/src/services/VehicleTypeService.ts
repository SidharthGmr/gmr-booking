import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IVehicleTypeService from './interfaces/IVehicleTypeService';
import {
  CreateVehicleTypeModel,
  CustomResponse as Response,
  ListResponseDto,
  UpdateVehicleTypeModel,
  VehicleTypeDto,
  VehicleTypeFilterParams,
  VehicleTypeListItemDto,
} from '@cms/types';

@injectable()
export default class VehicleTypeService implements IVehicleTypeService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreateVehicleTypeModel): Promise<AxiosResponse<Response<VehicleTypeDto>>> {
    return this.httpService.call().post<VehicleTypeDto, AxiosResponse<Response<VehicleTypeDto>>>('/vehicle-types', model);
  }

  getAll(params?: VehicleTypeFilterParams): Promise<AxiosResponse<Response<ListResponseDto<VehicleTypeListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<VehicleTypeListItemDto>, AxiosResponse<Response<ListResponseDto<VehicleTypeListItemDto>>>>('/vehicle-types', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<VehicleTypeDto>>> {
    return this.httpService.call().get<VehicleTypeDto, AxiosResponse<Response<VehicleTypeDto>>>(`/vehicle-types/${id}`);
  }

  update(id: number | string, model: UpdateVehicleTypeModel): Promise<AxiosResponse<Response<VehicleTypeDto>>> {
    return this.httpService.call().put<VehicleTypeDto, AxiosResponse<Response<VehicleTypeDto>>>(`/vehicle-types/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<VehicleTypeDto>>> {
    return this.httpService.call().delete<VehicleTypeDto, AxiosResponse<Response<VehicleTypeDto>>>(`/vehicle-types/${id}`);
  }
}
