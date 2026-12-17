import { CreateFareRuleModel, FareRuleDto, FareRuleFilterParams, ListResponseDto, UpdateFareRuleModel } from "@cms/types";

export interface IFareRuleRepository {
  findAll(filters?: FareRuleFilterParams): Promise<ListResponseDto<FareRuleDto>>;
  findById(id: number): Promise<FareRuleDto | null>;
  /**
   * The rule in force for a cab class at a moment: the class's own if there is one, else
   * the global fallback, else null and the caller uses the cab class's columns.
   */
  findApplicable(vehicleTypeId: number, at: Date): Promise<FareRuleDto | null>;
  create(model: CreateFareRuleModel, userId: string): Promise<FareRuleDto>;
  update(id: number, model: UpdateFareRuleModel): Promise<FareRuleDto>;
  delete(id: number): Promise<FareRuleDto>;
  /** Stands down the other active rules covering the same scope. */
  deactivateSiblings(id: number, vehicleTypeId: number | null): Promise<number>;
}
