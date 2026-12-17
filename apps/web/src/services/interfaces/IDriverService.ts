import { AxiosResponse } from 'axios';
import {
  DriverVerificationModel,
  CreateDriverModel,
  CustomResponse as Response,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  ListResponseDto,
  UpdateDriverModel,
} from '@cms/types';

export default interface IDriverService {
  create(model: CreateDriverModel): Promise<AxiosResponse<Response<DriverDto>>>;
  getAll(params?: DriverFilterParams): Promise<AxiosResponse<Response<ListResponseDto<DriverListItemDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<DriverDto>>>;
  /** Slim list for the booking form's driver picker; suspended drivers are left out. */
  getOptions(): Promise<AxiosResponse<Response<DriverOptionDto[]>>>;
  update(id: number | string, model: UpdateDriverModel): Promise<AxiosResponse<Response<DriverDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<DriverDto>>>;
  /** An administrator's verdict on a driver's licence. A driver cannot call this on themselves. */
  setVerification(id: number | string, model: DriverVerificationModel): Promise<AxiosResponse<Response<DriverDto>>>;
}
