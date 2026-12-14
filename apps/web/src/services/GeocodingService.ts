import type { ICoordinates, LocationInputDto } from '@taxi/shared';
import axios, { type AxiosInstance } from 'axios';
import { injectable } from 'inversify';
import { env } from '@/config/env';
import type IGeocodingService from './interfaces/IGeocodingService';

interface NominatimPlace {
  lat: string;
  lon: string;
  display_name: string;
}

const toLocation = (place: NominatimPlace): LocationInputDto => ({
  address: place.display_name,
  latitude: Number(place.lat),
  longitude: Number(place.lon),
});

export const coordsLabel = ({ latitude, longitude }: ICoordinates) =>
  `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

/**
 * Place search + reverse geocoding via OpenStreetMap Nominatim.
 * Failures degrade gracefully to raw coordinates — booking never depends on it.
 * Talks to an external host, so it owns its axios instance instead of IHttpService.
 */
@injectable()
export default class GeocodingService implements IGeocodingService {
  private readonly geocoder: AxiosInstance;

  constructor(geocoder = axios.create({ baseURL: env.geocoderUrl, timeout: 8_000 })) {
    this.geocoder = geocoder;
  }

  async search(query: string, near?: ICoordinates): Promise<LocationInputDto[]> {
    const { data } = await this.geocoder.get<NominatimPlace[]>('/search', {
      params: {
        q: query,
        format: 'jsonv2',
        limit: 6,
        addressdetails: 0,
        ...(env.geocoderCountries && { countrycodes: env.geocoderCountries }),
        // Prefer (not restrict to) places around `near`; without it, the whole country ranks equally.
        ...(near && {
          viewbox: `${near.longitude - 0.5},${near.latitude + 0.5},${near.longitude + 0.5},${near.latitude - 0.5}`,
        }),
      },
    });
    return data.map(toLocation);
  }

  async reverse(point: ICoordinates): Promise<LocationInputDto> {
    try {
      const { data } = await this.geocoder.get<NominatimPlace>('/reverse', {
        params: { lat: point.latitude, lon: point.longitude, format: 'jsonv2', zoom: 17 },
      });
      return data?.display_name ? toLocation(data) : { ...point, address: coordsLabel(point) };
    } catch {
      return { ...point, address: coordsLabel(point) };
    }
  }
}
