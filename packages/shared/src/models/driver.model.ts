import { AvailabilityStatus, VerificationStatus } from '../enums';
import { ISODateString, IUser } from './user.model';
import { IVehicle } from './vehicle.model';

export interface IDriverAvailability {
  status: AvailabilityStatus;
  lastOnlineAt: ISODateString | null;
  updatedAt: ISODateString;
}

export interface IDriver {
  id: string;
  userId: string;
  licenseNumber: string;
  licenseExpiry: ISODateString | null;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verifiedAt: ISODateString | null;
  averageRating: number;
  totalRatings: number;
  totalRides: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  user: IUser;
  availability: IDriverAvailability | null;
  vehicles: IVehicle[];
  activeVehicle: IVehicle | null;
}
