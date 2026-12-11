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
/*
 * Hosts. Token-style REST keys (the kind this install runs on) are only honoured as an
 * `access_token` query parameter on these two hosts; the same key is rejected outright by
 * atlas.mappls.com (Bearer auth) and by the key-in-path advancedmaps API - both verified
 * against the live account, so do not "modernise" these URLs back to those styles.
 */
const SEARCH_BASE = 'https://search.mappls.com/search/places/autosuggest/json';
const ROUTE_BASE = 'https://route.mappls.com/route/direction/route_adv/driving';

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

  const params = new URLSearchParams({ query, access_token: token });
  if (location) params.set('location', location);

  const response = await fetch(`${SEARCH_BASE}?${params.toString()}`, { cache: 'no-store' });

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
    // This endpoint usually returns no coordinates at all - just the eLoc. The picker
    // resolves the point with resolveELoc() when a suggestion is chosen.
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
interface RouteAdvPayload {
  routes?: { distance?: number; duration?: number; geometry?: { coordinates?: [number, number][] } }[];
  waypoints?: { location?: [number, number] }[];
}

/** One call shape for everything route_adv answers: distance, geometry, waypoint snapping. */
async function routeAdv(waypoints: string, extraParams: string): Promise<RouteAdvPayload> {
  const token = await getAccessToken();
  const response = await fetch(`${ROUTE_BASE}/${encodeURIComponent(waypoints)}?${extraParams}&access_token=${encodeURIComponent(token)}`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    if (response.status === 401) cachedToken = null;
    throw new MapplsError('Mappls route lookup failed', response.status === 401 ? 502 : response.status);
  }

  return (await response.json()) as RouteAdvPayload;
}

// Mappls takes lng,lat (not lat,lng), semicolon-separated, in the path.
const toWaypoints = (from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }): string =>
  `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;

export async function routeDistance(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): Promise<MapplsRoute> {
  const payload = await routeAdv(toWaypoints(from, to), 'overview=false&steps=false');
  const route = payload.routes?.[0];

  if (route?.distance == null) throw new MapplsError('Mappls returned no distance for these points', 502);

  return {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMinutes: route.duration == null ? 0 : Math.round(route.duration / 60),
  };
}

/**
 * The coordinates behind a Mappls place id (eLoc).
 *
 * The autosuggest endpoint hands back eLocs with no coordinates, but everything downstream
 * of a picker - the fare estimate, the booking, the map - runs on latitude/longitude. There
 * is no plain lookup endpoint a token-style key may call, so this asks the route engine for
 * a zero-length trip from the place to itself and reads the snapped waypoint, which is the
 * one route_adv feature that resolves an eLoc for us.
 */
export async function resolveELoc(eloc: string): Promise<{ latitude: number; longitude: number }> {
  const payload = await routeAdv(`${eloc};${eloc}`, 'overview=false&steps=false');
  const location = payload.waypoints?.[0]?.location;

  if (!location || location.length < 2) throw new MapplsError('Mappls could not locate this place', 502);

  return { latitude: location[1], longitude: location[0] };
}

export interface MapplsRoutePath extends MapplsRoute {
  /** The driven path as GeoJSON positions - [longitude, latitude] pairs, ready to draw. */
  coordinates: [number, number][];
}

/**
 * The full driven route between two points: distance, time and the path geometry.
 *
 * `routeDistance` above answers "how far" with one number and is what the fare pipeline
 * uses. This one exists for the booking map, which needs the shape of the road to draw it.
 * The two stay separate so the map can never become a dependency of pricing.
 */
export async function routeGeometry(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): Promise<MapplsRoutePath> {
  const payload = await routeAdv(toWaypoints(from, to), 'geometries=geojson&overview=full&steps=false');
  const route = payload.routes?.[0];
  if (route?.distance == null || !route.geometry?.coordinates?.length) {
    throw new MapplsError('Mappls returned no route for these points', 502);
  }

  return {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMinutes: route.duration == null ? 0 : Math.round(route.duration / 60),
    coordinates: route.geometry.coordinates,
  };
}
