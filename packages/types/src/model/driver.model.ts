import { DriverStatus, VerificationStatus } from "../enum/fleet.enum";

export interface CreateDriverModel {
  name: string;
  phone: string;
  email?: string | null;
  licenseNumber: string;
  licenseExpiry?: Date | string | null;
  photoUrl?: string | null;
  dateOfBirth?: Date | string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  joinedAt?: Date | string | null;
  status?: DriverStatus;
  notes?: string | null;
}

export type UpdateDriverModel = Partial<CreateDriverModel>;

/**
 * What a driver may change about their own record.
 *
 * Deliberately narrower than `UpdateDriverModel`: `status`, `verificationStatus` and the
 * trip and rating counters are the business's to set, not the driver's.
 */
export interface UpdateDriverProfileModel {
  name?: string;
  phone?: string;
  email?: string | null;
  licenseNumber?: string;
  licenseExpiry?: Date | string | null;
  photoUrl?: string | null;
  dateOfBirth?: Date | string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}

/** The driver's own availability switch. */
export interface UpdateDriverAvailabilityModel {
  isOnline: boolean;
}

/** An admin's verdict on a driver's application. */
export interface DriverVerificationModel {
  verificationStatus: VerificationStatus;
  verificationNotes?: string | null;
}
