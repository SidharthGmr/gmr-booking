import { DriverStatus, VerificationStatus } from "../enum/fleet.enum";

export interface DriverDto {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  licenseNumber: string | null;
  licenseExpiry: Date | string | null;
  photoUrl: string | null;
  dateOfBirth: Date | string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  joinedAt: Date | string | null;
  status: DriverStatus;
  /** Set once the driver holds a login of their own; null for a dispatch-only record. */
  userId: string | null;
  verificationStatus: VerificationStatus;
  verificationNotes: string | null;
  verifiedAt: Date | string | null;
  rating: number | null;
  ratingCount: number;
  totalTrips: number;
  notes: string | null;
  availability: DriverAvailabilityDto | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/**
 * What the driver controls from their own dashboard.
 *
 * `isOnline` is their switch; `isAvailable` is the system's - it drops the moment a ride is
 * accepted and returns when it ends. Work is offered only when both are true.
 */
export interface DriverAvailabilityDto {
  driverId: number;
  isOnline: boolean;
  isAvailable: boolean;
  lastUpdatedAt: Date | string;
}

/**
 * The driver's own view of themselves: their record, their cab, and where they stand.
 *
 * One call rather than four, because the driver dashboard needs all of it at once and
 * polls for it.
 */
export interface DriverProfileDto {
  driver: DriverDto;
  availability: DriverAvailabilityDto;
  /** The cabs registered to this driver. */
  vehicleCount: number;
  completedTrips: number;
  averageRating: number | null;
  reviewCount: number;
  /** Earnings from rides whose cash has actually been collected. */
  collectedEarnings: number;
  /** Set when a ride is under way; the dashboard leads with it. */
  activeBookingId: number | null;
}

/** List row; the address block and notes are left out of the table. */
export interface DriverListItemDto {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  licenseNumber: string | null;
  licenseExpiry: Date | string | null;
  photoUrl: string | null;
  city: string | null;
  status: DriverStatus;
  verificationStatus: VerificationStatus;
  isOnline: boolean;
  isAvailable: boolean;
  rating: number | null;
  ratingCount: number;
  totalTrips: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** What the booking form's driver picker needs, and nothing more. */
export interface DriverOptionDto {
  id: number;
  name: string;
  phone: string | null;
  status: DriverStatus;
}
