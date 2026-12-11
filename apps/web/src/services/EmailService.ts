import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CustomResponse as Response, EmailModel, ListResponseDto, PageFilterParams, sendEmailDto } from '@cms/types';
import { AxiosResponse } from 'axios';
import { injectable } from 'inversify';
import IEmailService from './interfaces/IEmailService';
import IHttpService from './interfaces/IHttpService';

@injectable()
export default class EmailService implements IEmailService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  send(model: EmailModel): Promise<AxiosResponse<Response<sendEmailDto>>> {
    return this.httpService.call().post<sendEmailDto, AxiosResponse<Response<sendEmailDto>>>('/email', model);
  }

  getAll(params?: PageFilterParams): Promise<AxiosResponse<Response<ListResponseDto<sendEmailDto>>>> {
    return this.httpService.call().get<ListResponseDto<sendEmailDto>, AxiosResponse<Response<ListResponseDto<sendEmailDto>>>>('/email', { params });
  }

  getById(id: number): Promise<AxiosResponse<Response<sendEmailDto>>> {
    return this.httpService.call().get<sendEmailDto, AxiosResponse<Response<sendEmailDto>>>(`/email/${id}`);
  }

  delete(id: number): Promise<AxiosResponse<Response<sendEmailDto>>> {
    return this.httpService.call().delete<sendEmailDto, AxiosResponse<Response<sendEmailDto>>>(`/email/${id}`);
  }
}
