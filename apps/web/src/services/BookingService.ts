import type {
  ApiResponse,
  BookingListParams,
  CancelBookingDto,
  CreateBookingDto,
  IBooking,
  PaginatedData,
  UpdateBookingStatusDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IBookingService from './interfaces/IBookingService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class BookingService implements IBookingService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  // ── Customer ──────────────────────────────────────────────

  async create(dto: CreateBookingDto): Promise<IBooking> {
    const { data } = await this.httpService.call().post<ApiResponse<IBooking>>('/bookings', dto);
    return data.data;
  }

  async listMine(params: BookingListParams): Promise<PaginatedData<IBooking>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IBooking>>>('/bookings/mine', { params: cleanParams(params) });
    return data.data;
  }

  // ── Customer + driver ─────────────────────────────────────

  async getActive(): Promise<IBooking | null> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IBooking | null>>('/bookings/active');
    return data.data;
  }

  async getById(id: string): Promise<IBooking> {
    const { data } = await this.httpService.call().get<ApiResponse<IBooking>>(`/bookings/${id}`);
    return data.data;
  }

  // ── Customer + admin ──────────────────────────────────────

  async cancel(id: string, dto: CancelBookingDto): Promise<IBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IBooking>>(`/bookings/${id}/cancel`, dto);
    return data.data;
  }

  // ── Driver ────────────────────────────────────────────────

  async listRequests(): Promise<IBooking[]> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IBooking[]>>('/bookings/requests');
    return data.data;
  }

  async listForDriver(params: BookingListParams): Promise<PaginatedData<IBooking>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IBooking>>>('/bookings/driver', {
        params: cleanParams(params),
      });
    return data.data;
  }

  async accept(id: string): Promise<IBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IBooking>>(`/bookings/${id}/accept`);
    return data.data;
  }

  async reject(id: string): Promise<null> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<null>>(`/bookings/${id}/reject`);
    return data.data;
  }

  async updateStatus(id: string, dto: UpdateBookingStatusDto): Promise<IBooking> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IBooking>>(`/bookings/${id}/status`, dto);
    return data.data;
  }

  // ── Admin ─────────────────────────────────────────────────

  async listAll(params: BookingListParams): Promise<PaginatedData<IBooking>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IBooking>>>('/bookings', { params: cleanParams(params) });
    return data.data;
  }
}
