import { CreateVehicleModel, DriverVehicleModel, ListResponseDto, UpdateDriverVehicleModel, UpdateVehicleModel, VehicleDto, VehicleFilterParams, VehicleListItemDto, VehicleOptionDto } from "@cms/types";

export interface IVehicleService {
  create(model: CreateVehicleModel, actorUserId: string): Promise<VehicleDto>;
  getAll(filters?: VehicleFilterParams): Promise<ListResponseDto<VehicleListItemDto>>;
  getById(id: number): Promise<VehicleDto>;
  getOptions(): Promise<VehicleOptionDto[]>;
  update(id: number, model: UpdateVehicleModel, actorUserId: string): Promise<VehicleDto>;
  /** Refused while the cab still has an open booking. */
  delete(id: number, actorUserId: string): Promise<VehicleDto>;

  /* Driver self-service: every method resolves the caller's own driver record first. */

  /** The cabs on the signed-in driver's record. */
  getForDriverUser(userId: string): Promise<VehicleDto[]>;
  /** Registers a cab onto the caller; their first cab becomes active automatically. */
  createForDriverUser(userId: string, model: DriverVehicleModel): Promise<VehicleDto>;
  updateForDriverUser(userId: string, vehicleId: number, model: UpdateDriverVehicleModel): Promise<VehicleDto>;
  /** Which of their cabs the driver is behind the wheel of today. Refused mid-ride. */
  setActiveForDriverUser(userId: string, vehicleId: number): Promise<VehicleDto>;
  /** Soft-removes the driver's own cab; refused while it has open bookings. */
  deleteForDriverUser(userId: string, vehicleId: number): Promise<VehicleDto>;
}
