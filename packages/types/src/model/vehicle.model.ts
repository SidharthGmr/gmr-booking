import { FuelType, VehicleStatus } from "../enum/fleet.enum";

export interface CreateVehicleModel {
  registrationNumber: string;
  vehicleTypeId: number;
  /** The driver this cab is usually assigned to. */
  driverId?: number | null;
  make?: string | null;
  model?: string | null;
  manufactureYear?: number | null;
  color?: string | null;
  seatingCapacity?: number;
  fuelType?: FuelType;
  insuranceExpiry?: Date | string | null;
  fitnessExpiry?: Date | string | null;
  permitExpiry?: Date | string | null;
  pucExpiry?: Date | string | null;
  odometerKm?: number | null;
  imageUrl?: string | null;
  status?: VehicleStatus;
  notes?: string | null;
}

export type UpdateVehicleModel = Partial<CreateVehicleModel>;

/**
 * What a driver may say about their own cab.
 *
 * Narrower than `CreateVehicleModel` on purpose: `driverId` is always the caller (a driver
 * cannot register a cab onto someone else), and `status` stays the business's - a suspended
 * cab does not come back because its owner edited a form.
 */
export interface DriverVehicleModel {
  registrationNumber: string;
  vehicleTypeId: number;
  make?: string | null;
  model?: string | null;
  manufactureYear?: number | null;
  color?: string | null;
  seatingCapacity?: number;
  fuelType?: string;
  imageUrl?: string | null;
}

export type UpdateDriverVehicleModel = Partial<DriverVehicleModel>;
