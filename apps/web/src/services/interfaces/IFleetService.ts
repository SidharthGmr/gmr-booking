import type {
  AdminAlertListParams,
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

export default interface IFleetService {
  // Drivers
  listDrivers(params: FleetDriverListParams): Promise<PaginatedData<IFleetDriver>>;
  createDriver(dto: CreateFleetDriverDto): Promise<IFleetDriver>;
  updateDriver(id: string, dto: UpdateFleetDriverDto): Promise<IFleetDriver>;
  removeDriver(id: string): Promise<null>;

  // Cars
  listCars(params: FleetCarListParams): Promise<PaginatedData<IFleetCar>>;
  createCar(dto: CreateFleetCarDto): Promise<IFleetCar>;
  updateCar(id: string, dto: UpdateFleetCarDto): Promise<IFleetCar>;
  removeCar(id: string): Promise<null>;

  // Bookings
  listBookings(params: FleetBookingListParams): Promise<PaginatedData<IFleetBooking>>;
  createBooking(dto: CreateFleetBookingDto): Promise<IFleetBooking>;
  updateBooking(id: string, dto: UpdateFleetBookingDto): Promise<IFleetBooking>;
  updateBookingStatus(id: string, dto: UpdateFleetBookingStatusDto): Promise<IFleetBooking>;
  availability(date: string): Promise<IFleetAvailability>;
  markBackAtBase(id: string): Promise<IFleetBooking>;
  regenerateLink(id: string): Promise<IFleetBooking>;

  // Admin alerts
  alerts(params: AdminAlertListParams): Promise<IAdminAlertFeed>;
  markAlertRead(id: string): Promise<IAdminAlert>;
  markAllAlertsRead(): Promise<{ count: number }>;
}
