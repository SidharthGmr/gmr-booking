/**
 * Shapes for the map lookups the web app proxies (`/api/geo/*`).
 *
 * These cross a wire (browser -> Next route handler), so they live here with every other
 * DTO even though the Express API never sees them. The route handlers return them inside
 * the usual `CustomResponse` envelope.
 *
 * The map itself is Leaflet, which only draws; the lookups behind these shapes are served
 * by the OpenStreetMap stack (Nominatim for search, OSRM for routing). Nothing in them
 * names a provider, so swapping that stack is a change to `apps/web/src/lib/geo.ts` alone.
 */

export interface GeoPointDto {
  latitude: number;
  longitude: number;
}

export interface PlaceSuggestionDto {
  /** The geocoder's own id for the place. Carried only so a list has a stable key. */
  placeId: string | null;
  /** The heading line: the place itself. */
  placeName: string;
  /** The muted second line: where that place is. */
  placeAddress: string;
  /**
   * Always present. A suggestion with no point cannot be priced, so the proxy drops it
   * rather than offering a choice that would dead-end at the fare step.
   */
  latitude: number;
  longitude: number;
}

export interface RoadRouteDto {
  /** Road distance in kilometres, one decimal. */
  distanceKm: number;
  /** Driving time in minutes. */
  durationMinutes: number;
  /** The driven path as GeoJSON positions - [longitude, latitude] pairs, ready to draw. */
  coordinates: [number, number][];
}
