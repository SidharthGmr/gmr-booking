import type { AxiosInstance } from 'axios';

export default interface IHttpService {
  /** Authenticated axios instance — anything behind a login. */
  call(): AxiosInstance;
  /** Unauthenticated axios instance — sign-up and login only. */
  externalCall(): AxiosInstance;
}
