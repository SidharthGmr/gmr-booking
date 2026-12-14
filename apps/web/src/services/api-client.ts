import type { ApiErrorResponse, ApiFieldError } from '@taxi/shared';
import axios, { AxiosError } from 'axios';
import { env } from '@/config/env';
import { AUTH_EXPIRED_EVENT, tokenStorage } from '@/lib/token-storage';

/** Normalised error thrown by every service call. */
export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly code?: string,
    public readonly fieldErrors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

const toApiClientError = (error: AxiosError<ApiErrorResponse>): ApiClientError => {
  const status = error.response?.status;
  const body = error.response?.data;

  const message =
    body?.message ??
    (error.code === 'ECONNABORTED'
      ? 'The server took too long to respond. Please try again.'
      : !error.response
        ? 'Cannot reach the server. Check your connection and try again.'
        : 'Something went wrong. Please try again.');

  return new ApiClientError(message, status, body?.code, body?.errors ?? []);
};

/**
 * Authenticated instance — everything behind a login goes through this.
 * Attaches the bearer token and broadcasts session expiry on a 401.
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(toApiClientError(error));
  },
);

/**
 * Unauthenticated instance — sign-up and login only. Same base URL, **no** bearer
 * token and **no** session-expiry handling: a 401 here is a real answer about the
 * credentials, not an expired session.
 */
export const externalClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

externalClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => Promise.reject(toApiClientError(error)),
);

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

/** Drop empty filter values so they don't end up as `?status=` in the URL. */
export const cleanParams = <T extends object>(params: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Partial<T>;
