import type { AxiosInstance } from 'axios';
import { injectable } from 'inversify';
import { apiClient, externalClient } from './api-client';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class HttpService implements IHttpService {
  /** Authenticated instance — attaches the bearer token and handles session expiry. */
  call(): AxiosInstance {
    return apiClient;
  }

  /** Unauthenticated instance — sign-up and login only (a 401 there is a real answer). */
  externalCall(): AxiosInstance {
    return externalClient;
  }
}
