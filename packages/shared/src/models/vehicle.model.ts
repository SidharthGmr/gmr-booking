import { VehicleType } from '../enums';
import { ISODateString } from './user.model';

export interface IVehicle {
  id: string;
  driverId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  type: VehicleType;
  seats: number;
  /** The vehicle the driver is currently using for rides. Only one per driver. */
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  /** Included in admin listings. */
  driverName?: string;
}
