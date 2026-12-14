import { ICoordinates } from '../models/location.model';

export interface CreateFareRuleDto {
  name: string;
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
  isActive?: boolean;
}

export type UpdateFareRuleDto = Partial<Omit<CreateFareRuleDto, 'isActive'>>;

export interface FareEstimateRequestDto {
  pickup: ICoordinates;
  dropoff: ICoordinates;
}

export interface FareEstimateDto {
  fareRuleId: string;
  distanceKm: number;
  estimatedDurationMin: number;
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
  distanceFare: number;
  estimatedFare: number;
}
