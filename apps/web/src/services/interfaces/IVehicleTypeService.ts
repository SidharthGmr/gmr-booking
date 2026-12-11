import { AxiosResponse } from 'axios';
import {
  CreateVehicleTypeModel,
  CustomResponse as Response,
  ListResponseDto,
  UpdateVehicleTypeModel,
  VehicleTypeDto,
  VehicleTypeFilterParams,
  VehicleTypeListItemDto,
} from '@cms/types';

export default interface IVehicleTypeService {
  create(model: CreateVehicleTypeModel): Promise<AxiosResponse<Response<VehicleTypeDto>>>;
  getAll(params?: VehicleTypeFilterParams): Promise<AxiosResponse<Response<ListResponseDto<VehicleTypeListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<VehicleTypeDto>>>;
  update(id: number | string, model: UpdateVehicleTypeModel): Promise<AxiosResponse<Response<VehicleTypeDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<VehicleTypeDto>>>;
}
