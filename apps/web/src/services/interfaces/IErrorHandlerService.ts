 

import { AxiosResponse } from 'axios';
import { CustomResponse as Response } from '@cms/types';

export default interface IErrorHandlerService {
  getErrorMessage<T>(error: AxiosResponse<Response<T>>): string;
}
