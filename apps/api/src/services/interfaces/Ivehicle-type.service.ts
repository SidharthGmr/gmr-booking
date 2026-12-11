import {
  CreateVehicleTypeModel,
  ListResponseDto,
  PublicRateCardDto,
  UpdateVehicleTypeModel,
  VehicleTypeDto,
  VehicleTypeFilterParams,
  VehicleTypeListItemDto,
} from "@cms/types";

export interface IVehicleTypeService {
  create(model: CreateVehicleTypeModel, actorUserId: string): Promise<VehicleTypeDto>;
  getAll(filters?: VehicleTypeFilterParams): Promise<ListResponseDto<VehicleTypeListItemDto>>;
  getById(id: number): Promise<VehicleTypeDto>;
  update(id: number, model: UpdateVehicleTypeModel, actorUserId: string): Promise<VehicleTypeDto>;
  /** Refused while any booking still references the class. */
  delete(id: number, actorUserId: string): Promise<VehicleTypeDto>;
  /**
   * The published rate card, for the public site.
   *
   * A taxi firm's fares are public by nature, so this needs no token - but it answers with
   * only what a rider needs, and each class carries whether a driver is actually on the road
   * to take it, so the homepage never advertises a cab nobody can send.
   */
  getPublicRateCard(): Promise<PublicRateCardDto[]>;
}
