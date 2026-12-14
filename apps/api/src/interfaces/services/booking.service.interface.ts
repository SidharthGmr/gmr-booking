import {
  BookingListParams,
  CancelBookingDto,
  CreateBookingDto,
  IBooking,
  PaginatedData,
  UpdateBookingStatusDto,
} from '@taxi/shared';
import { AuthUser } from '../common/auth-user.interface';

export interface IBookingService {
  create(customerId: string, dto: CreateBookingDto): Promise<IBooking>;
  getById(actor: AuthUser, id: string): Promise<IBooking>;
  getActive(actor: AuthUser): Promise<IBooking | null>;
  listForCustomer(customerId: string, params: BookingListParams): Promise<PaginatedData<IBooking>>;
  listForDriver(userId: string, params: BookingListParams): Promise<PaginatedData<IBooking>>;
  listOpenRequests(userId: string): Promise<IBooking[]>;
  listAll(params: BookingListParams): Promise<PaginatedData<IBooking>>;
  accept(userId: string, id: string): Promise<IBooking>;
  reject(userId: string, id: string): Promise<void>;
  updateStatus(userId: string, id: string, dto: UpdateBookingStatusDto): Promise<IBooking>;
  cancel(actor: AuthUser, id: string, dto: CancelBookingDto): Promise<IBooking>;
}
