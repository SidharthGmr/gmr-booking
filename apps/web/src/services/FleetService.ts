import type {
  AdminAlertListParams,
  ApiResponse,
  CreateFleetBookingDto,
  CreateFleetCarDto,
  CreateFleetDriverDto,
  FleetBookingListParams,
  FleetCarListParams,
  FleetDriverListParams,
  IAdminAlert,
  IAdminAlertFeed,
  IFleetAvailability,
  IFleetBooking,
  IFleetCar,
  IFleetDriver,
  PaginatedData,
  UpdateFleetBookingDto,
  UpdateFleetBookingStatusDto,
  UpdateFleetCarDto,
  UpdateFleetDriverDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IFleetService from './interfaces/IFleetService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class FleetService implements IFleetService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  // ── Drivers ───────────────────────────────────────────────

  async listDrivers(params: FleetDriverListParams): Promise<PaginatedData<IFleetDriver>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IFleetDriver>>>('/fleet/drivers', {
        params: cleanParams(params),
      });
    return data.data;
  }

  async createDriver(dto: CreateFleetDriverDto): Promise<IFleetDriver> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IFleetDriver>>('/fleet/drivers', dto);
    return data.data;
  }

  async updateDriver(id: string, dto: UpdateFleetDriverDto): Promise<IFleetDriver> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFleetDriver>>(`/fleet/drivers/${id}`, dto);
    return data.data;
  }

  async removeDriver(id: string): Promise<null> {
    const { data } = await this.httpService
      .call()
      .delete<ApiResponse<null>>(`/fleet/drivers/${id}`);
    return data.data;
  }

  // ── Cars ──────────────────────────────────────────────────

  async listCars(params: FleetCarListParams): Promise<PaginatedData<IFleetCar>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IFleetCar>>>('/fleet/cars', { params: cleanParams(params) });
    return data.data;
  }

  async createCar(dto: CreateFleetCarDto): Promise<IFleetCar> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IFleetCar>>('/fleet/cars', dto);
    return data.data;
  }

  async updateCar(id: string, dto: UpdateFleetCarDto): Promise<IFleetCar> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFleetCar>>(`/fleet/cars/${id}`, dto);
    return data.data;
  }

  async removeCar(id: string): Promise<null> {
    const { data } = await this.httpService
      .call()
      .delete<ApiResponse<null>>(`/fleet/cars/${id}`);
    return data.data;
  }

  // ── Bookings ──────────────────────────────────────────────

  async listBookings(params: FleetBookingListParams): Promise<PaginatedData<IFleetBooking>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IFleetBooking>>>('/fleet/bookings', {
        params: cleanParams(params),
      });
    return data.data;
  }

  async createBooking(dto: CreateFleetBookingDto): Promise<IFleetBooking> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IFleetBooking>>('/fleet/bookings', dto);
    return data.data;
  }

  async updateBooking(id: string, dto: UpdateFleetBookingDto): Promise<IFleetBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFleetBooking>>(`/fleet/bookings/${id}`, dto);
    return data.data;
  }

  async updateBookingStatus(id: string, dto: UpdateFleetBookingStatusDto): Promise<IFleetBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFleetBooking>>(`/fleet/bookings/${id}/status`, dto);
    return data.data;
  }

  async availability(date: string): Promise<IFleetAvailability> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IFleetAvailability>>('/fleet/availability', { params: { date } });
    return data.data;
  }

  async markBackAtBase(id: string): Promise<IFleetBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFleetBooking>>(`/fleet/bookings/${id}/return-state`, {
        state: 'BACK_AT_BASE',
      });
    return data.data;
  }

  async regenerateLink(id: string): Promise<IFleetBooking> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IFleetBooking>>(`/fleet/bookings/${id}/regenerate-link`);
    return data.data;
  }

  // ── Admin alerts ──────────────────────────────────────────

  async alerts(params: AdminAlertListParams): Promise<IAdminAlertFeed> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IAdminAlertFeed>>('/admin-alerts', { params: cleanParams(params) });
    return data.data;
  }

  async markAlertRead(id: string): Promise<IAdminAlert> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IAdminAlert>>(`/admin-alerts/${id}/read`);
    return data.data;
  }

  async markAllAlertsRead(): Promise<{ count: number }> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<{ count: number }>>('/admin-alerts/read-all');
    return data.data;
  }
}
