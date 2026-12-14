import { VehicleType } from '../enums';

export interface CreateVehicleDto {
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  type: VehicleType;
  seats: number;
}

export type UpdateVehicleDto = Partial<CreateVehicleDto>;
