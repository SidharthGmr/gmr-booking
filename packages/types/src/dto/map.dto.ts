/**
 * Shapes for the map lookups the web app proxies to Mappls (`/api/mappls/*`).
 *
 * These cross a wire (browser -> Next route handler), so they live here with every other
 * DTO even though the Express API never sees them. The route handlers return them inside
 * the usual `CustomResponse` envelope.
 */

export interface GeoPointDto {
  latitude: number;
  longitude: number;
}

export interface MapplsSuggestionDto {
  /** Mappls' own place id. The search endpoint returns no coordinates - this resolves them. */
  eLoc: string | null;
  placeName: string;
  placeAddress: string;
  latitude: number | null;
  longitude: number | null;
}

export interface RoadRouteDto {
  /** Road distance in kilometres, one decimal. */
  distanceKm: number;
  /** Driving time in minutes. */
  durationMinutes: number;
  /** The driven path as GeoJSON positions - [longitude, latitude] pairs, ready to draw. */
  coordinates: [number, number][];
}
