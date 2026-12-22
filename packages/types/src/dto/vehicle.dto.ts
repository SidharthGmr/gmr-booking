import { FuelType, VehicleStatus } from "../enum/fleet.enum";

/** The cab class as it appears nested inside a vehicle or booking payload. */
export interface VehicleTypeSummaryDto {
  id: number;
  name: string;
  slug: string;
}

/** The driver as nested inside a vehicle or booking payload. */
export interface DriverSummaryDto {
  id: number;
  name: string;
  /** Null until the driver has completed their profile (a Google sign-up starts without one). */
  phone: string | null;
}

export interface VehicleDto {
  id: number;
  registrationNumber: string;
  vehicleTypeId: number;
  vehicleType: VehicleTypeSummaryDto | null;
  driverId: number | null;
  driver: DriverSummaryDto | null;
  make: string | null;
  model: string | null;
  manufactureYear: number | null;
  color: string | null;
  seatingCapacity: number;
  fuelType: FuelType;
  insuranceExpiry: Date | string | null;
  fitnessExpiry: Date | string | null;
  permitExpiry: Date | string | null;
  pucExpiry: Date | string | null;
  odometerKm: number | null;
  imageUrl: string | null;
  status: VehicleStatus;
  /** True on the one cab this driver is behind the wheel of today. */
  isActiveForDriver: boolean;
  notes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

export interface VehicleListItemDto {
  id: number;
  registrationNumber: string;
  vehicleType: VehicleTypeSummaryDto | null;
  driver: DriverSummaryDto | null;
  make: string | null;
  model: string | null;
  color: string | null;
  seatingCapacity: number;
  fuelType: FuelType;
  insuranceExpiry: Date | string | null;
  fitnessExpiry: Date | string | null;
  permitExpiry: Date | string | null;
  status: VehicleStatus;
  isActiveForDriver: boolean;
  imageUrl: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** What the booking form's cab picker needs. */
export interface VehicleOptionDto {
  id: number;
  registrationNumber: string;
  vehicleTypeId: number;
  status: VehicleStatus;
  driverId: number | null;
}
