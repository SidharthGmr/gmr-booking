import { CustomResponse, GeoPointDto, MapplsSuggestionDto, RoadRouteDto } from '@cms/types';
import { injectable } from 'inversify';

import IMapService, { MapLookupError } from './interfaces/IMapService';

@injectable()
export default class MapService implements IMapService {
  /**
   * Same-origin fetch, not HttpService: these endpoints authenticate with the NextAuth
   * session cookie, which the browser sends by itself. Adding the API's bearer/clientId
   * headers here would be meaningless at best and misleading at worst.
   */
  private async get<T>(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${path}?${params.toString()}`, { signal });

    let body: CustomResponse<T> | null = null;
    try {
      body = (await response.json()) as CustomResponse<T>;
    } catch {
      // A gateway error page is not JSON; the throw below covers it.
    }

    if (!response.ok || !body?.success) {
      throw new MapLookupError(body?.message ?? 'Map lookup failed', response.status);
    }

    return body.data as T;
  }

  async autosuggest(query: string, near?: GeoPointDto | null, signal?: AbortSignal): Promise<MapplsSuggestionDto[]> {
    const params = new URLSearchParams({ query });
    if (near) params.set('location', `${near.latitude},${near.longitude}`);
    return this.get<MapplsSuggestionDto[]>('/api/mappls/autosuggest', params, signal);
  }

  async resolveELoc(eloc: string, signal?: AbortSignal): Promise<GeoPointDto> {
    return this.get<GeoPointDto>('/api/mappls/eloc', new URLSearchParams({ eloc }), signal);
  }

  async route(from: GeoPointDto, to: GeoPointDto, signal?: AbortSignal): Promise<RoadRouteDto> {
    const params = new URLSearchParams({
      fromLat: String(from.latitude),
      fromLng: String(from.longitude),
      toLat: String(to.latitude),
      toLng: String(to.longitude),
    });
    return this.get<RoadRouteDto>('/api/mappls/route', params, signal);
  }
}
