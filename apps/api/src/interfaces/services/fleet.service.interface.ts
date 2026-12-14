import {
  AdminAlertListParams,
  DriverTripAction,
  IAdminAlert,
  IAdminAlertFeed,
  IDriverTrip,
  UpdateFleetReturnStateDto,
  CreateFleetBookingDto,
  CreateFleetCarDto,
  CreateFleetDriverDto,
  FleetAvailabilityParams,
  FleetBookingListParams,
  FleetCarListParams,
  FleetDriverListParams,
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
import { AuthUser } from '../common/auth-user.interface';

/**
 * Every method takes the acting user: an ADMIN works on the whole fleet,
 * while an AGENT only ever sees and touches rows they own.
 */
export interface IFleetDriverService {
  list(actor: AuthUser, params: FleetDriverListParams): Promise<PaginatedData<IFleetDriver>>;
  getById(actor: AuthUser, id: string): Promise<IFleetDriver>;
  create(actor: AuthUser, dto: CreateFleetDriverDto): Promise<IFleetDriver>;
  update(actor: AuthUser, id: string, dto: UpdateFleetDriverDto): Promise<IFleetDriver>;
  remove(actor: AuthUser, id: string): Promise<void>;
}

export interface IFleetCarService {
  list(actor: AuthUser, params: FleetCarListParams): Promise<PaginatedData<IFleetCar>>;
  getById(actor: AuthUser, id: string): Promise<IFleetCar>;
  create(actor: AuthUser, dto: CreateFleetCarDto): Promise<IFleetCar>;
  update(actor: AuthUser, id: string, dto: UpdateFleetCarDto): Promise<IFleetCar>;
  remove(actor: AuthUser, id: string): Promise<void>;
}

export interface IFleetBookingService {
  list(actor: AuthUser, params: FleetBookingListParams): Promise<PaginatedData<IFleetBooking>>;
  getById(actor: AuthUser, id: string): Promise<IFleetBooking>;
  create(actor: AuthUser, dto: CreateFleetBookingDto): Promise<IFleetBooking>;
  update(actor: AuthUser, id: string, dto: UpdateFleetBookingDto): Promise<IFleetBooking>;
  updateStatus(
    actor: AuthUser,
    id: string,
    dto: UpdateFleetBookingStatusDto,
  ): Promise<IFleetBooking>;
  availability(actor: AuthUser, params: FleetAvailabilityParams): Promise<IFleetAvailability>;
  updateReturnState(
    actor: AuthUser,
    id: string,
    dto: UpdateFleetReturnStateDto,
  ): Promise<IFleetBooking>;
  regenerateLink(actor: AuthUser, id: string): Promise<IFleetBooking>;
  getDriverTrip(token: string): Promise<IDriverTrip>;
  driverAction(token: string, action: DriverTripAction): Promise<IDriverTrip>;
}

export interface IAdminAlertService {
  list(params: AdminAlertListParams): Promise<IAdminAlertFeed>;
  markRead(id: string): Promise<IAdminAlert>;
  markAllRead(): Promise<number>;
}
