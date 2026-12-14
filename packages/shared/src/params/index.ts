import {
  AvailabilityStatus,
  BookingStatus,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  PaymentMethod,
  PaymentStatus,
  SortOrder,
  UserRole,
  UserStatus,
  VehicleType,
  VerificationStatus,
} from '../enums';

/** Route params */
export interface IdParams {
  id: string;
}

/** Query params shared by every list endpoint. */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface ListParams extends PaginationParams {
  search?: string;
  sortOrder?: SortOrder;
}

export interface UserListParams extends ListParams {
  role?: UserRole;
  status?: UserStatus;
}

export interface DriverListParams extends ListParams {
  verificationStatus?: VerificationStatus;
  availability?: AvailabilityStatus;
}

export interface VehicleListParams extends ListParams {
  type?: VehicleType;
  isActive?: boolean;
}

export interface FareRuleListParams extends ListParams {
  isActive?: boolean;
}

export interface BookingListParams extends ListParams {
  status?: BookingStatus;
  /** ISO date (inclusive) */
  from?: string;
  /** ISO date (inclusive) */
  to?: string;
}

export interface PaymentListParams extends ListParams {
  status?: PaymentStatus;
  method?: PaymentMethod;
}

export interface ReviewListParams extends ListParams {
  rating?: number;
  driverId?: string;
}

export interface DashboardParams {
  /** Trend window in days (default 7). */
  days?: number;
}

export interface FleetDriverListParams extends ListParams {
  isActive?: boolean;
}

export interface FleetCarListParams extends ListParams {
  type?: VehicleType;
  isActive?: boolean;
}

export interface FleetBookingListParams extends ListParams {
  /** YYYY-MM-DD */
  date?: string;
  status?: FleetBookingStatus;
  type?: FleetBookingType;
  carId?: string;
  driverId?: string;
  returnState?: FleetReturnState;
}

export interface FleetAvailabilityParams {
  /** YYYY-MM-DD — defaults to today (fleet time zone). */
  date?: string;
}

export interface AdminAlertListParams {
  unreadOnly?: boolean;
  limit?: number;
}
