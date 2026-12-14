import type { ICoordinates } from '@taxi/shared';

/** One drivable route along the road network. */
export interface RoadRoute {
  /** `[lat, lng]` pairs ready for a Leaflet polyline. */
  points: [number, number][];
  distanceKm: number;
  durationMin: number;
}

/**
 * Road directions between two points via an OSRM server.
 * Failures degrade gracefully to an empty list — the map falls back to a
 * straight line and booking never depends on it.
 */
export default interface IRoutingService {
  /** Drivable routes, best first, alternatives after. Empty when routing is unavailable. */
  routes(pickup: ICoordinates, dropoff: ICoordinates): Promise<RoadRoute[]>;
}
