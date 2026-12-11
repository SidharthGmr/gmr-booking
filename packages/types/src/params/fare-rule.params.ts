import { PageFilterParams } from "./page.params";

export interface FareRuleFilterParams extends PageFilterParams {
  vehicleTypeId?: number | null;
  isActive?: boolean | null;
}
