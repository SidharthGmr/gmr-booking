import { Status } from "../enum/status.enum";

export interface CreateVehicleTypeModel {
  name: string;
  /** Derived from the name when omitted; always normalised server-side. */
  slug?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  passengerCapacity?: number;
  luggageCapacity?: number;
  baseFare?: number;
  baseKm?: number;
  perKmRate?: number;
  perMinuteRate?: number;
  minimumFare?: number;
  waitingChargePerHour?: number;
  nightSurchargePercent?: number;
  cancellationFee?: number;
  status?: Status;
  displayOrder?: number;
}

export type UpdateVehicleTypeModel = Partial<CreateVehicleTypeModel>;
