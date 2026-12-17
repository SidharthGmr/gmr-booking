import { GeoPointDto, PlaceSuggestionDto, RoadRouteDto } from '@cms/types';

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
 * Place search and routing, via the app's own `/api/geo/*` proxies.
 *
 * Unlike the other services this one does not go through HttpService: the proxies live on
 * the Next.js origin (session cookie auth), not the Express API (bearer + clientId), so the
 * axios instance pointed at the API is the wrong transport for them.
 *
 * There is no "resolve this suggestion to a point" call, and deliberately so: every
 * suggestion the proxy returns already carries its coordinates.
 */
export default interface IMapService {
  /** Suggestions for an address box. `near` biases results towards a point. */
  autosuggest(query: string, near?: GeoPointDto | null, signal?: AbortSignal): Promise<PlaceSuggestionDto[]>;
  /** Road distance, time and path between two points, for drawing. */
  route(from: GeoPointDto, to: GeoPointDto, signal?: AbortSignal): Promise<RoadRouteDto>;
}
