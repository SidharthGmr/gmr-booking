import { AvailabilityStatus, VerificationStatus } from '../enums';

export interface UpdateDriverProfileDto {
  licenseNumber?: string;
  /** ISO date (YYYY-MM-DD) or null to clear. */
  licenseExpiry?: string | null;
}

/** Drivers toggle ONLINE / OFFLINE. ON_TRIP is managed by the system. */
export interface UpdateAvailabilityDto {
  status: typeof AvailabilityStatus.ONLINE | typeof AvailabilityStatus.OFFLINE;
}

export interface VerifyDriverDto {
  status: typeof VerificationStatus.VERIFIED | typeof VerificationStatus.REJECTED;
  note?: string;
}

export interface DriverStatsDto {
  totalRides: number;
  ridesToday: number;
  totalEarnings: number;
  earningsToday: number;
  pendingCashCollection: number;
  averageRating: number;
  totalRatings: number;
}
