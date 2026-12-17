/**
 * Geocoding and routing, server-side only - import this from route handlers under
 * `src/app/api/geo/*` and nothing else.
 *
 * Leaflet draws maps; it does not geocode or route. Those two jobs are done here by the
 * OpenStreetMap stack that pairs with it:
 *
 *  - **Nominatim** answers address search (`autosuggest`). Unlike the place API this
 *    replaced, every result already carries its coordinates, so choosing a suggestion
 *    costs no second lookup.
 *  - **OSRM** answers road distance, driving time and the driven path (`routeDistance`,
 *    `routeGeometry`).
 *
 * Neither needs an API key, which is why nothing here is secret and the whole file could,
 * in principle, run in the browser. It does not, for two reasons that outlive keys:
 * Nominatim's usage policy is enforced per client and is far easier to honour from one
 * server than from every open tab (see the gate below), and keeping the proxy means the
 * hosts can be swapped for a paid or self-hosted instance without touching a component.
 *
 * Both hosts are env-overridable for exactly that reason. The public instances are a fair
 * starting point, not a production plan: they are rate-limited, unmetered and carry no SLA.
 *
 *   NOMINATIM_BASE_URL     default https://nominatim.openstreetmap.org
 *   OSRM_BASE_URL          default https://router.project-osrm.org
 *   GEOCODER_USER_AGENT    identifies this install to Nominatim, as its policy requires
 *   GEOCODER_COUNTRY_CODES comma-separated ISO codes the search is confined to
 */

/**
 * An unset variable means "use the public instance"; one set to an empty string means
 * "switch this off". `??` rather than `||` is what tells those two apart - with `||` a
 * deliberate blank silently falls back to the default, and the off switch below never fires.
 */
const host = (value: string | undefined, fallback: string): string => (value === undefined ? fallback : value).trim().replace(/\/+$/, '');

const NOMINATIM_BASE = host(process.env.NOMINATIM_BASE_URL, 'https://nominatim.openstreetmap.org');
const OSRM_BASE = host(process.env.OSRM_BASE_URL, 'https://router.project-osrm.org');

/**
 * Nominatim's policy requires a User-Agent that identifies the application. A generic
 * install name is deliberate: this is sent to a third party on every search, so it must
 * never carry an operator's name or email unless they put one here themselves.
 */
const USER_AGENT = process.env.GEOCODER_USER_AGENT?.trim() || 'cms-booking/1.0 (+https://openstreetmap.org/copyright)';

/** The fleet works one country; results from elsewhere are noise in a pickup box. */
const COUNTRY_CODES = process.env.GEOCODER_COUNTRY_CODES ?? 'in';

/** Suggestions per query. More than this overflows the dropdown without helping anyone. */
const SUGGESTION_LIMIT = 8;

export class GeoLookupError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'GeoLookupError';
  }
}

/**
 * Blanking either host is the supported way to switch the lookups off: the proxies then
 * answer 503 and the pickers say so plainly rather than offering a search that cannot work.
 */
export const isGeoConfigured = (): boolean => !!NOMINATIM_BASE && !!OSRM_BASE;

/* ------------------------------------------------------------------ nominatim politeness */

/**
 * Nominatim's public instance allows at most one request a second, per client, and means
 * it. The browser already debounces and React Query already caches, but neither of those
 * binds a *second* tab - the gate does, because every tab's search arrives here.
 *
 * Serialised through one promise chain rather than a token bucket: requests are few and
 * strictly ordered, and a queue that cannot burst is the one shape that cannot breach the
 * policy. In-memory, so it is per server instance - the honest limit of a serverless
 * deployment, and the reason a busy install should point NOMINATIM_BASE_URL at its own.
 */
const MIN_INTERVAL_MS = 1100;
let gate: Promise<void> = Promise.resolve();
let lastCallAt = 0;

function throttled<T>(run: () => Promise<T>): Promise<T> {
  const result = gate.then(async () => {
    const wait = Math.max(0, lastCallAt + MIN_INTERVAL_MS - Date.now());
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastCallAt = Date.now();
    return run();
  });
  // The gate must advance even when a call fails, or one error would stall every search after it.
  gate = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

/**
 * A small result cache, which the usage policy asks for as much as speed does: backspacing
 * through a query replays locally instead of re-asking. Capped so a long-lived server
 * cannot grow it without bound.
 */
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 200;
const suggestionCache = new Map<string, { expiresAt: number; value: PlaceSuggestion[] }>();

function readCache(key: string): PlaceSuggestion[] | null {
  const hit = suggestionCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    suggestionCache.delete(key);
    return null;
  }
  return hit.value;
}

function writeCache(key: string, value: PlaceSuggestion[]): void {
  if (suggestionCache.size >= CACHE_MAX_ENTRIES) {
    // Map iterates in insertion order, so the first key is the oldest written.
    const oldest = suggestionCache.keys().next();
    if (!oldest.done) suggestionCache.delete(oldest.value);
  }
  suggestionCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
}

/* ------------------------------------------------------------------ geocoding */

export interface PlaceSuggestion {
  /** Nominatim's own id for the place. Carried only so the list has a stable React key. */
  placeId: string | null;
  placeName: string;
  placeAddress: string;
  latitude: number;
  longitude: number;
}

interface NominatimResult {
  place_id?: number | string;
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
}

const toCoordinate = (value: string | undefined): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Split Nominatim's one long `display_name` into a heading and the rest.
 *
 * The dropdown shows a bold line and a muted line; `display_name` is a single comma string
 * ("Pune Junction, Agarkar Nagar, Pune, ..."). The first segment is the place, the rest is
 * where it is - which is exactly the two lines the list wants.
 */
function splitDisplayName(result: NominatimResult): { placeName: string; placeAddress: string } {
  const parts = (result.display_name ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  const named = (result.name ?? '').trim();
  if (named) {
    // Drop the leading segment when it only repeats the name, so it is not shown twice.
    const rest = parts[0] === named ? parts.slice(1) : parts;
    return { placeName: named, placeAddress: rest.join(', ') };
  }

  return { placeName: parts[0] ?? '', placeAddress: parts.slice(1).join(', ') };
}

/**
 * A soft bias towards a point - the rider's position, or the pickup when choosing a drop -
 * so "station" finds the local one rather than one 800 km away.
 *
 * Nominatim takes a viewbox rather than a centre. `bounded=0` keeps it a preference, not a
 * filter: a genuine match outside the box still ranks, it just ranks lower.
 */
function viewboxAround(location: string | undefined): string | null {
  if (!location) return null;
  const [latitude, longitude] = location.split(',').map((value) => Number(value.trim()));
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const span = 0.5; // degrees - roughly a 55 km radius, about one city and its approaches
  return [longitude - span, latitude + span, longitude + span, latitude - span].join(',');
}

/** Place suggestions for the pickup / drop boxes. */
export async function autosuggest(query: string, location?: string): Promise<PlaceSuggestion[]> {
  if (!isGeoConfigured()) throw new GeoLookupError('Place search is not configured', 503);

  const viewbox = viewboxAround(location);
  const cacheKey = `${query.toLowerCase()}|${viewbox ?? ''}`;

  const cached = readCache(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(SUGGESTION_LIMIT),
  });
  if (COUNTRY_CODES) params.set('countrycodes', COUNTRY_CODES);
  if (viewbox) {
    params.set('viewbox', viewbox);
    params.set('bounded', '0');
  }

  const response = await throttled(() =>
    fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      cache: 'no-store',
    })
  );

  if (!response.ok) {
    throw new GeoLookupError('Place search failed', response.status === 429 ? 503 : 502);
  }

  const payload = (await response.json()) as NominatimResult[];

  const places = (Array.isArray(payload) ? payload : []).flatMap<PlaceSuggestion>((result) => {
    const latitude = toCoordinate(result.lat);
    const longitude = toCoordinate(result.lon);
    // A result with no point cannot be priced, so it is not offered at all.
    if (latitude == null || longitude == null) return [];

    const { placeName, placeAddress } = splitDisplayName(result);
    if (!placeName) return [];

    return [{ placeId: result.place_id == null ? null : String(result.place_id), placeName, placeAddress, latitude, longitude }];
  });

  writeCache(cacheKey, places);
  return places;
}

/* ------------------------------------------------------------------ routing */

export interface RoadRoute {
  /** Road distance in kilometres, rounded to one decimal. */
  distanceKm: number;
  /** Driving time in minutes, rounded to the nearest minute. */
  durationMinutes: number;
}

export interface RoadRoutePath extends RoadRoute {
  /** The driven path as GeoJSON positions - [longitude, latitude] pairs, ready to draw. */
  coordinates: [number, number][];
}

interface OsrmPayload {
  code?: string;
  routes?: { distance?: number; duration?: number; geometry?: { coordinates?: [number, number][] } }[];
}

/** OSRM takes lng,lat (not lat,lng), semicolon-separated, in the path. */
const toWaypoints = (from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }): string =>
  `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;

async function osrm(waypoints: string, extraParams: string): Promise<OsrmPayload> {
  if (!isGeoConfigured()) throw new GeoLookupError('Routing is not configured', 503);

  const response = await fetch(`${OSRM_BASE}/route/v1/driving/${waypoints}?${extraParams}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new GeoLookupError('Route lookup failed', response.status === 429 ? 503 : 502);
  }

  const payload = (await response.json()) as OsrmPayload;
  // OSRM answers 200 with a code for routing failures - NoRoute, NoSegment and friends.
  if (payload.code && payload.code !== 'Ok') {
    throw new GeoLookupError('No road route between these points', 502);
  }
  return payload;
}

const toKilometres = (metres: number): number => Math.round((metres / 1000) * 10) / 10;
const toMinutes = (seconds: number | undefined): number => (seconds == null ? 0 : Math.round(seconds / 60));

/**
 * Road distance and driving time between two points.
 *
 * This is what the booking form fills `estimatedDistanceKm` from, which the fare quote is
 * then computed against - so a straight-line guess would under-price every hill road.
 */
export async function routeDistance(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): Promise<RoadRoute> {
  const payload = await osrm(toWaypoints(from, to), 'overview=false&steps=false&alternatives=false');
  const route = payload.routes?.[0];

  if (route?.distance == null) throw new GeoLookupError('No distance for these points', 502);

  return { distanceKm: toKilometres(route.distance), durationMinutes: toMinutes(route.duration) };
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
): Promise<RoadRoutePath> {
  const payload = await osrm(toWaypoints(from, to), 'overview=full&geometries=geojson&steps=false&alternatives=false');
  const route = payload.routes?.[0];

  if (route?.distance == null || !route.geometry?.coordinates?.length) {
    throw new GeoLookupError('No road route between these points', 502);
  }

  return {
    distanceKm: toKilometres(route.distance),
    durationMinutes: toMinutes(route.duration),
    coordinates: route.geometry.coordinates,
  };
}
