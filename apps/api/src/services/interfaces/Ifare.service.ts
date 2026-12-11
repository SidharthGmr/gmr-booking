import { FareEstimateDto, FareEstimateModel, FareQuoteDto, FareRuleSourceDto, VehicleTypeDto } from "@cms/types";

/** The fare lines a priced trip produces, before any admin override. */
export interface PricedTrip {
  baseFare: number;
  distanceFare: number;
  nightSurcharge: number;
  taxAmount: number;
  totalFare: number;
  /** True when the class minimum was the floor rather than the computed total. */
  minimumFareApplied: boolean;
}

/** The rates a trip is priced from, whatever supplied them. */
export interface PriceCard {
  baseFare: number;
  baseKm: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  nightSurchargePercent: number;
}

export interface IFareService {
  /** The card in force for a cab class at a moment, and which rule produced it. */
  resolvePriceCard(vehicleTypeId: number, at: Date): Promise<{ card: PriceCard; applied: FareRuleSourceDto; vehicleType: VehicleTypeDto }>;
  /** Pure arithmetic: the same function every quote and every booking is priced by. */
  priceTrip(card: PriceCard, distanceKm: number, durationMinutes: number | null, pickupAt: Date): PricedTrip;
  /** One cab class, priced, with the rule that priced it named. */
  quote(vehicleTypeId: number, distanceKm: number, durationMinutes: number | null, pickupAt: Date): Promise<FareQuoteDto>;
  /** Every published cab class, priced for one pair of coordinates. */
  estimate(model: FareEstimateModel): Promise<FareEstimateDto>;
}
