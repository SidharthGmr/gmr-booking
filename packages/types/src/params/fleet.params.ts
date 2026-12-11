import { DriverStatus, FuelType, VehicleStatus, VerificationStatus } from "../enum/fleet.enum";
import { Status } from "../enum/status.enum";
import { PageFilterParams } from "./page.params";

export interface VehicleTypeFilterParams extends PageFilterParams {
  status?: Status | null;
  includeDeleted?: boolean;
}

export interface DriverFilterParams extends PageFilterParams {
  status?: DriverStatus | null;
  verificationStatus?: VerificationStatus | null;
  city?: string | null;
  /** Only drivers whose licence has already lapsed, or lapses within 30 days. */
  licenceExpiringSoon?: boolean;
  /** Only drivers currently on the road. */
  onlineOnly?: boolean;
  includeDeleted?: boolean;
}

export interface VehicleFilterParams extends PageFilterParams {
  status?: VehicleStatus | null;
  vehicleTypeId?: number | null;
  driverId?: number | null;
  fuelType?: FuelType | null;
  /** Only cabs with insurance, fitness, permit or PUC lapsed or lapsing within 30 days. */
  documentsExpiringSoon?: boolean;
  includeDeleted?: boolean;
}
