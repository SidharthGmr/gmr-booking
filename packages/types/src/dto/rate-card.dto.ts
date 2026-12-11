/**
 * A cab class as the public site shows it.
 *
 * Deliberately narrower than `VehicleTypeDto`: a visitor needs to know what a cab seats and
 * what it costs, not the cancellation fee, the waiting charge or when the row was edited.
 * The rates are the ones a quote would actually use, so the homepage cannot drift from the
 * price the booking is made at.
 */
export interface PublicRateCardDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  passengerCapacity: number;
  luggageCapacity: number;
  baseFare: number;
  /** Kilometres the base fare already covers. */
  baseKm: number;
  perKmRate: number;
  minimumFare: number;
  /** Added to a night pickup as a percentage; 0 when the class has no night rate. */
  nightSurchargePercent: number;
  /** True when at least one approved, online driver is currently able to take this class. */
  isAvailable: boolean;
}
