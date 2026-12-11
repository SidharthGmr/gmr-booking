/**
 * Mappls (MapmyIndia) access. Server-side only — import this from route handlers under
 * `src/app/api/mappls/*` and nothing else. It reads `process.env` values with no
 * `NEXT_PUBLIC_` prefix, so importing it into a client component would fail at runtime
 * rather than leak, but the rule is the point: the REST key never crosses to the browser.
 *
 * Two keys are in play and they are not interchangeable:
 *
 *  - `NEXT_PUBLIC_MAPPLS_MAP_KEY` is the map SDK key. It is meant to be public — it goes in
 *    the tile request the browser makes — and lives in `src/config/index.ts`.
 *  - `MAPPLS_REST_KEY` (and the OAuth client secret, if the account uses one) signs place
 *    search and distance calls. It must never reach the browser, which is the whole reason
 *    these calls are proxied through route handlers instead of made from the form.
 *
 * Mappls has moved to OAuth2 client-credentials. Accounts still on a plain REST key work
 * too: set `MAPPLS_REST_KEY` alone and it is used as the access token directly. Set
 * `MAPPLS_CLIENT_ID` + `MAPPLS_CLIENT_SECRET` and a real token is fetched and cached.
 */

const TOKEN_URL = 'https://outpost.mappls.com/api/security/oauth/token';
const SEARCH_BASE = 'https://atlas.mappls.com/api/places';
const ROUTE_BASE = 'https://apis.mappls.com/advancedmaps/v1';

/** Refresh a little before the real expiry so an in-flight request cannot race it. */
const TOKEN_SKEW_MS = 60_000;

let cachedToken: { value: string; expiresAt: number } | null = null;

export class MapplsError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'MapplsError';
  }
}

export const isMapplsConfigured = (): boolean =>
  !!process.env.MAPPLS_REST_KEY || !!(process.env.MAPPLS_CLIENT_ID && process.env.MAPPLS_CLIENT_SECRET);

async function getAccessToken(): Promise<string> {
  const clientId = process.env.MAPPLS_CLIENT_ID;
  const clientSecret = process.env.MAPPLS_CLIENT_SECRET;

  // No OAuth pair configured: the REST key is the token.
  if (!clientId || !clientSecret) {
    const restKey = process.env.MAPPLS_REST_KEY;
    if (!restKey) throw new MapplsError('Mappls is not configured', 503);
    return restKey;
  }

  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
    cache: 'no-store',
  });

  if (!response.ok) throw new MapplsError('Could not authenticate with Mappls', 502);

  const payload = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!payload.access_token) throw new MapplsError('Mappls returned no access token', 502);

  cachedToken = {
    value: payload.access_token,
    expiresAt: Date.now() + Math.max(0, (payload.expires_in ?? 3600) * 1000 - TOKEN_SKEW_MS),
  };
  return cachedToken.value;
}

export interface MapplsPlace {
  /** Mappls' own place id (eLoc). Kept so a later call can resolve the exact point. */
  eLoc: string | null;
  placeName: string;
  placeAddress: string;
  latitude: number | null;
  longitude: number | null;
}

interface RawSuggestion {
  eLoc?: string;
  placeName?: string;
  placeAddress?: string;
  latitude?: string | number;
  longitude?: string | number;
  entryLatitude?: string | number;
  entryLongitude?: string | number;
}

const toCoordinate = (value: string | number | undefined): number | null => {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Place suggestions for the pickup / drop boxes.
 *
 * `location` biases results towards a point — the dispatcher's city — so "station" finds the
 * local one rather than one 800 km away.
 */
export async function autosuggest(query: string, location?: string): Promise<MapplsPlace[]> {
  const token = await getAccessToken();

  const params = new URLSearchParams({ query });
  if (location) params.set('location', location);

  const response = await fetch(`${SEARCH_BASE}/search/json?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    // A stale cached token is the common cause; drop it so the next call re-fetches.
    if (response.status === 401) cachedToken = null;
    throw new MapplsError('Mappls place search failed', response.status === 401 ? 502 : response.status);
  }

  const payload = (await response.json()) as { suggestedLocations?: RawSuggestion[] };

  return (payload.suggestedLocations ?? []).map((item) => ({
    eLoc: item.eLoc ?? null,
    placeName: item.placeName ?? '',
    placeAddress: item.placeAddress ?? '',
    // Mappls returns the entry point separately; for a cab the entry point is the useful one.
    latitude: toCoordinate(item.entryLatitude ?? item.latitude),
    longitude: toCoordinate(item.entryLongitude ?? item.longitude),
  }));
}

export interface MapplsRoute {
  /** Road distance in kilometres, rounded to one decimal. */
  distanceKm: number;
  /** Driving time in minutes, rounded to the nearest minute. */
  durationMinutes: number;
}

/**
 * Road distance and driving time between two points.
 *
 * This is what the booking form fills `estimatedDistanceKm` from, which the fare quote is
 * then computed against — so a straight-line guess would under-price every hill road.
 */
export async function routeDistance(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): Promise<MapplsRoute> {
  const token = await getAccessToken();

  // Mappls takes lng,lat (not lat,lng), semicolon-separated, in the path.
  const coordinates = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const response = await fetch(`${ROUTE_BASE}/${token}/distance_matrix/driving/${coordinates}?rtype=0`, { cache: 'no-store' });

  if (!response.ok) {
    if (response.status === 401) cachedToken = null;
    throw new MapplsError('Mappls distance lookup failed', response.status === 401 ? 502 : response.status);
  }

  const payload = (await response.json()) as { results?: { distances?: number[][]; durations?: number[][] } };

  // A 1x1 matrix: the single cell is the trip. Metres and seconds.
  const metres = payload.results?.distances?.[0]?.[1] ?? payload.results?.distances?.[0]?.[0];
  const seconds = payload.results?.durations?.[0]?.[1] ?? payload.results?.durations?.[0]?.[0];

  if (metres == null) throw new MapplsError('Mappls returned no distance for these points', 502);

  return {
    distanceKm: Math.round((metres / 1000) * 10) / 10,
    durationMinutes: seconds == null ? 0 : Math.round(seconds / 60),
  };
}
