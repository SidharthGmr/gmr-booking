/**
 * The price card a fare is quoted from.
 *
 * Money arrives as `number`: the columns are Prisma `Decimal(10,2)` and the repository
 * converts on the way out, so no screen ever handles a Decimal object.
 */
export interface FareRuleDto {
  id: number;
  name: string;
  /** Null means the rule is the fallback for every cab class. */
  vehicleTypeId: number | null;
  vehicleTypeName: string | null;
  baseFare: number;
  /** Kilometres the base fare already covers. */
  baseKm: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  nightSurchargePercent: number;
  isActive: boolean;
  effectiveFrom: Date | string;
  notes: string | null;
  createdById: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/**
 * The rule a quote was actually priced from, named so the customer can see where a number
 * came from rather than being handed a total to take on trust.
 */
export interface FareRuleSourceDto {
  /** Null when no rule matched and the cab class's own columns were used. */
  fareRuleId: number | null;
  source: 'VEHICLE_TYPE_RULE' | 'GLOBAL_RULE' | 'VEHICLE_TYPE_CARD';
  name: string;
}
