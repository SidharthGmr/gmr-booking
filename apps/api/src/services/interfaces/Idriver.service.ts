import {
  CreateDriverModel,
  DriverAvailabilityDto,
  DriverDto,
  DriverFilterParams,
  DriverListItemDto,
  DriverOptionDto,
  DriverProfileDto,
  DriverVerificationModel,
  ListResponseDto,
  UpdateDriverModel,
  UpdateDriverProfileModel,
} from "@cms/types";
import type IUnitOfWork from "../../repository/interfaces/iunitofwork.repository";

/** The transaction client the unit of work hands a callback. */
type TransactionClient = Parameters<Parameters<IUnitOfWork['transaction']>[0]>[0];

export interface IDriverService {
  create(model: CreateDriverModel, actorUserId: string): Promise<DriverDto>;
  getAll(filters?: DriverFilterParams): Promise<ListResponseDto<DriverListItemDto>>;
  getById(id: number): Promise<DriverDto>;
  getOptions(): Promise<DriverOptionDto[]>;
  update(id: number, model: UpdateDriverModel, actorUserId: string): Promise<DriverDto>;
  /** Refused while the driver still has an open booking. */
  delete(id: number, actorUserId: string): Promise<DriverDto>;

  /** The driver record behind a signed-in account. */
  getByUserId(userId: string): Promise<DriverDto>;
  /** Everything the driver dashboard leads with, in one call. */
  getProfile(userId: string): Promise<DriverProfileDto>;
  /** What a driver may change about themselves - narrower than `update`. */
  updateOwnProfile(userId: string, model: UpdateDriverProfileModel): Promise<DriverDto>;
  getOwnAvailability(userId: string): Promise<DriverAvailabilityDto>;
  /** The driver's own online switch; `isAvailable` follows the ride, not the driver. */
  setOwnAvailability(userId: string, isOnline: boolean): Promise<DriverAvailabilityDto>;

  /** An admin approving or rejecting a driver's licence. */
  setVerification(id: number, model: DriverVerificationModel, actorUserId: string): Promise<DriverDto>;
  /** Holds or frees a driver as a ride starts and ends, inside the caller's transaction. */
  syncEngagement(driverId: number, engaged: boolean, client: TransactionClient): Promise<void>;
  /** Throws with the reason when this driver may not take the next ride. */
  assertCanAcceptRides(driver: DriverDto): Promise<void>;
}
