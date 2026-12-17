/** Driver and vehicle enums - the fleet side of the booking domain. */

export type DriverStatus = 'AVAILABLE' | 'ON_TRIP' | 'OFF_DUTY' | 'ON_LEAVE' | 'SUSPENDED';

export enum DriverStatusEnum {
  Available = 'AVAILABLE',
  OnTrip = 'ON_TRIP',
  OffDuty = 'OFF_DUTY',
  OnLeave = 'ON_LEAVE',
  Suspended = 'SUSPENDED',
}

export const DRIVER_STATUS_LABELS: Record<DriverStatus, string> = {
  AVAILABLE: 'Available',
  ON_TRIP: 'On trip',
  OFF_DUTY: 'Off duty',
  ON_LEAVE: 'On leave',
  SUSPENDED: 'Suspended',
};

/** A suspended driver must never be handed a booking; everyone else may be assigned. */
export const ASSIGNABLE_DRIVER_STATUSES: DriverStatus[] = ['AVAILABLE', 'ON_TRIP', 'OFF_DUTY', 'ON_LEAVE'];

/** Whether the back office has cleared a driver to take bookings. */
export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export enum VerificationStatusEnum {
  Pending = 'PENDING',
  Approved = 'APPROVED',
  Rejected = 'REJECTED',
}

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  PENDING: 'Awaiting review',
  APPROVED: 'Verified',
  REJECTED: 'Rejected',
};

export type VehicleStatus = 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE' | 'RETIRED';

export enum VehicleStatusEnum {
  Active = 'ACTIVE',
  Maintenance = 'MAINTENANCE',
  Inactive = 'INACTIVE',
  Retired = 'RETIRED',
}

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  ACTIVE: 'Active',
  MAINTENANCE: 'In maintenance',
  INACTIVE: 'Inactive',
  RETIRED: 'Retired',
};

export type FuelType = 'PETROL' | 'DIESEL' | 'CNG' | 'ELECTRIC' | 'HYBRID';

export enum FuelTypeEnum {
  Petrol = 'PETROL',
  Diesel = 'DIESEL',
  Cng = 'CNG',
  Electric = 'ELECTRIC',
  Hybrid = 'HYBRID',
}

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  PETROL: 'Petrol',
  DIESEL: 'Diesel',
  CNG: 'CNG',
  ELECTRIC: 'Electric',
  HYBRID: 'Hybrid',
};
