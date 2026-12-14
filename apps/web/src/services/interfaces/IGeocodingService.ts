import type { ICoordinates, LocationInputDto } from '@taxi/shared';

/**
 * Place search + reverse geocoding via OpenStreetMap Nominatim.
 * Failures degrade gracefully to raw coordinates — booking never depends on it.
 */
export default interface IGeocodingService {
  search(query: string, near?: ICoordinates): Promise<LocationInputDto[]>;
  reverse(point: ICoordinates): Promise<LocationInputDto>;
}
