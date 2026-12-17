import { Status } from "../enum/status.enum";

/**
 * A cab class and its price card.
 *
 * The money columns are Prisma `Decimal`s, which arrive as objects on the API and as
 * strings over JSON. The repository converts them to `number` once, on the way out, so
 * every consumer gets the same shape and nothing has to guess.
 */
export interface VehicleTypeDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  passengerCapacity: number;
  luggageCapacity: number;
  baseFare: number;
  baseKm: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  waitingChargePerHour: number;
  nightSurchargePercent: number;
  cancellationFee: number;
  status: Status;
  displayOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/** The slim row the list renders, and what the booking form's cab-class picker reads. */
export interface VehicleTypeListItemDto {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  passengerCapacity: number;
  luggageCapacity: number;
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
  status: Status;
  displayOrder: number;
  /** How many cabs of this class are on the fleet; drives the "in use" warning on delete. */
  vehicleCount?: number;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}
