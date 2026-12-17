import { ListResponseDto, VehicleTypeDto, VehicleTypeFilterParams, VehicleTypeListItemDto } from "@cms/types";

export interface IVehicleTypeRepository {
  findAll(filters?: VehicleTypeFilterParams): Promise<ListResponseDto<VehicleTypeListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<VehicleTypeDto | null>;
  /** True when another row already owns this slug; `exceptId` skips the row being updated. */
  slugExists(slug: string, exceptId?: number): Promise<boolean>;
  delete(id: number, userId: string): Promise<VehicleTypeDto>;
  /** How many bookings reference this class, soft-deleted ones included. */
  countBookings(id: number): Promise<number>;
  /** How many cabs are filed under this class. */
  countVehicles(id: number): Promise<number>;
}
