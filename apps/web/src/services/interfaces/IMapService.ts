import { GeoPointDto, MapplsSuggestionDto, RoadRouteDto } from '@cms/types';

/**
 * A lookup the map proxy refused. `status` is the HTTP status so callers can tell
 * "not configured" (503, stop asking) from a transient failure worth retrying.
 */
export class MapLookupError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'MapLookupError';
  }
}

/**
 * Place search and routing, via the app's own `/api/mappls/*` proxies.
 *
 * Unlike the other services this one does not go through HttpService: the proxies live on
 * the Next.js origin (session cookie auth), not the Express API (bearer + clientId), so the
 * axios instance pointed at the API is the wrong transport for them.
 */
export default interface IMapService {
  /** Suggestions for an address box. `near` biases results towards a point. */
  autosuggest(query: string, near?: GeoPointDto | null, signal?: AbortSignal): Promise<MapplsSuggestionDto[]>;
  /** The coordinates behind a suggestion's eLoc - the search endpoint returns none itself. */
  resolveELoc(eloc: string, signal?: AbortSignal): Promise<GeoPointDto>;
  /** Road distance, time and path between two points, for drawing. */
  route(from: GeoPointDto, to: GeoPointDto, signal?: AbortSignal): Promise<RoadRouteDto>;
}
