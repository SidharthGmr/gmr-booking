import { injectable } from 'inversify';
import { AxiosResponse } from 'axios';
import { TYPES } from '@/config/types';
import { container } from '@/config/ioc';
import IHttpService from './interfaces/IHttpService';
import IDriverService from './interfaces/IDriverService';
import {
  CreateDriverModel,
  CustomResponse as Response,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  ListResponseDto,
  UpdateDriverModel,
} from '@cms/types';

@injectable()
export default class DriverService implements IDriverService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CreateDriverModel): Promise<AxiosResponse<Response<DriverDto>>> {
    return this.httpService.call().post<DriverDto, AxiosResponse<Response<DriverDto>>>('/drivers', model);
  }

  getAll(params?: DriverFilterParams): Promise<AxiosResponse<Response<ListResponseDto<DriverListItemDto>>>> {
    return this.httpService
      .call()
      .get<ListResponseDto<DriverListItemDto>, AxiosResponse<Response<ListResponseDto<DriverListItemDto>>>>('/drivers', { params });
  }

  getById(id: number | string): Promise<AxiosResponse<Response<DriverDto>>> {
    return this.httpService.call().get<DriverDto, AxiosResponse<Response<DriverDto>>>(`/drivers/${id}`);
  }

  getOptions(): Promise<AxiosResponse<Response<DriverOptionDto[]>>> {
    return this.httpService.call().get<DriverOptionDto[], AxiosResponse<Response<DriverOptionDto[]>>>('/drivers/options');
  }

  update(id: number | string, model: UpdateDriverModel): Promise<AxiosResponse<Response<DriverDto>>> {
    return this.httpService.call().put<DriverDto, AxiosResponse<Response<DriverDto>>>(`/drivers/${id}`, model);
  }

  delete(id: number | string): Promise<AxiosResponse<Response<DriverDto>>> {
    return this.httpService.call().delete<DriverDto, AxiosResponse<Response<DriverDto>>>(`/drivers/${id}`);
  }
}
