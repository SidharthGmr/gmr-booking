import { ListResponseDto, VehicleDto, VehicleFilterParams, VehicleListItemDto, VehicleOptionDto } from "@cms/types";

export interface IVehicleRepository {
  findAll(filters?: VehicleFilterParams): Promise<ListResponseDto<VehicleListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<VehicleDto | null>;
  /** The slim list the booking form's cab picker reads; active cabs only. */
  findOptions(): Promise<VehicleOptionDto[]>;
  /** True when another cab already carries this registration. */
  registrationExists(registrationNumber: string, exceptId?: number): Promise<boolean>;
  delete(id: number, userId: string): Promise<VehicleDto>;
  countActiveBookings(id: number): Promise<number>;
  /** Cabs of this class that could take a ride right now; drives the estimate's availability flag. */
  countBookable(vehicleTypeId: number): Promise<number>;
  /** The cabs registered to one driver. */
  findByDriver(driverId: number): Promise<VehicleDto[]>;
  /** The active cab a driver would take a ride in, if they have one. */
  findPrimaryForDriver(driverId: number): Promise<VehicleDto | null>;
  /** Makes one cab the driver's active vehicle, standing their others down atomically. */
  setActiveForDriver(driverId: number, vehicleId: number): Promise<VehicleDto>;
}
