import type {
  BookingListParams,
  CancelBookingDto,
  CreateBookingDto,
  IBooking,
  PaginatedData,
  UpdateBookingStatusDto,
} from '@taxi/shared';

export default interface IBookingService {
  // Customer
  create(dto: CreateBookingDto): Promise<IBooking>;
  listMine(params: BookingListParams): Promise<PaginatedData<IBooking>>;

  // Customer + driver
  getActive(): Promise<IBooking | null>;
  getById(id: string): Promise<IBooking>;

  // Customer + admin
  cancel(id: string, dto: CancelBookingDto): Promise<IBooking>;

  // Driver
  listRequests(): Promise<IBooking[]>;
  listForDriver(params: BookingListParams): Promise<PaginatedData<IBooking>>;
  accept(id: string): Promise<IBooking>;
  reject(id: string): Promise<null>;
  updateStatus(id: string, dto: UpdateBookingStatusDto): Promise<IBooking>;

  // Admin
  listAll(params: BookingListParams): Promise<PaginatedData<IBooking>>;
}
