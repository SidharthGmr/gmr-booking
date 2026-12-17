export interface CreateFareRuleModel {
  name: string;
  /** Omit, or send null, for a rule that covers every cab class. */
  vehicleTypeId?: number | null;
  baseFare: number;
  baseKm?: number;
  perKmRate: number;
  perMinuteRate?: number;
  minimumFare?: number;
  nightSurchargePercent?: number;
  isActive?: boolean;
  effectiveFrom?: Date | string | null;
  notes?: string | null;
}

export type UpdateFareRuleModel = Partial<CreateFareRuleModel>;
