import type { ApiResponse, DriverTripAction, IDriverTrip } from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IDriverTripService from './interfaces/IDriverTripService';
import type IHttpService from './interfaces/IHttpService';

/** Public, no-login endpoints used by the fleet driver's trip page. */
@injectable()
export default class DriverTripService implements IDriverTripService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async get(token: string): Promise<IDriverTrip> {
    const { data } = await this.httpService.call().get<ApiResponse<IDriverTrip>>(`/trips/${token}`);
    return data.data;
  }

  async act(token: string, action: DriverTripAction): Promise<IDriverTrip> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IDriverTrip>>(`/trips/${token}/actions`, { action });
    return data.data;
  }
}
