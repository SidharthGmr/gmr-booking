import { AxiosResponse } from 'axios';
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

export default interface IVehicleService {
  create(model: CreateVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>>;
  getAll(params?: VehicleFilterParams): Promise<AxiosResponse<Response<ListResponseDto<VehicleListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<VehicleDto>>>;
  /** Slim list for the booking form's cab picker; active cabs only. */
  getOptions(): Promise<AxiosResponse<Response<VehicleOptionDto[]>>>;
  update(id: number | string, model: UpdateVehicleModel): Promise<AxiosResponse<Response<VehicleDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<VehicleDto>>>;
}
