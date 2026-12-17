import { CreateFareRuleModel, FareRuleDto, FareRuleFilterParams, ListResponseDto, UpdateFareRuleModel } from "@cms/types";

export interface IFareRuleService {
  getAll(filters?: FareRuleFilterParams): Promise<ListResponseDto<FareRuleDto>>;
  getById(id: number): Promise<FareRuleDto>;
  /** The rule a cab class would be priced by right now; null falls back to its price card. */
  getApplicable(vehicleTypeId: number, at?: Date): Promise<FareRuleDto | null>;
  create(model: CreateFareRuleModel, actorUserId: string): Promise<FareRuleDto>;
  update(id: number, model: UpdateFareRuleModel, actorUserId: string): Promise<FareRuleDto>;
  /** Activating one rule stands down the others covering the same scope. */
  setActive(id: number, isActive: boolean, actorUserId: string): Promise<FareRuleDto>;
  delete(id: number): Promise<FareRuleDto>;
}
