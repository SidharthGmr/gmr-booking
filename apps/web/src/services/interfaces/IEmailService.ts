import { CustomResponse as Response, EmailModel, ListResponseDto, PageFilterParams, sendEmailDto } from '@cms/types';
import { AxiosResponse } from 'axios';

/**
 * Transactional email, kept as wired infrastructure on request even though no screen sends
 * from the browser yet: the API owns delivery (Brevo), and this is the client for the
 * `/email` module when it lands there. Nothing here is newsletter-related - that feature
 * was removed; one-off sends to a recipient are what remain.
 */
export default interface IEmailService {
  send(model: EmailModel): Promise<AxiosResponse<Response<sendEmailDto>>>;
  getAll(params?: PageFilterParams): Promise<AxiosResponse<Response<ListResponseDto<sendEmailDto>>>>;
  getById(id: number): Promise<AxiosResponse<Response<sendEmailDto>>>;
  delete(id: number): Promise<AxiosResponse<Response<sendEmailDto>>>;
}
