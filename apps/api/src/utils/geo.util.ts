/**
 * Geographic distance.
 *
 * This is the straight-line distance between two points on the globe - the Haversine
 * formula - and not the distance a car actually drives. The two differ by a meaningful
 * margin in any real city, which is why every figure derived from this is labelled an
 * estimate in the API and on screen.
 *
 * It is isolated here, behind `estimateTripDistance`, so swapping in a routing provider
 * later is a change to one function rather than to the booking module.
 */

/** Mean radius of the Earth in kilometres, the usual value for Haversine. */
const EARTH_RADIUS_KM = 6371;

/** Average city speed assumed when turning a distance into a duration, km/h. */
const ASSUMED_AVERAGE_SPEED_KMH = 28;

/** Minutes added for getting out of and into a kerbside, so a 1 km hop is not "2 minutes". */
const FIXED_TRIP_OVERHEAD_MINUTES = 4;

/**
 * How much longer the road is than the crow's flight.
 *
 * A straight line understates a real journey in any gridded city. 1.3 is the conventional
 * detour index for urban road networks; it is applied to the duration only, while the
 * distance stays honest about being a straight line.
 */
const ROAD_DETOUR_FACTOR = 1.3;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface DistanceEstimate {
  /** Straight-line kilometres, rounded to two decimals. */
  distanceKm: number;
  /** A whole number of minutes, never less than one. */
  durationMinutes: number;
  source: 'HAVERSINE' | 'ROUTE_PROVIDER';
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** True for a coordinate that is a real point on Earth. */
export const isValidCoordinate = (point: Partial<Coordinates> | null | undefined): point is Coordinates =>
  point != null &&
  typeof point.latitude === 'number' &&
  typeof point.longitude === 'number' &&
  Number.isFinite(point.latitude) &&
  Number.isFinite(point.longitude) &&
  point.latitude >= -90 &&
  point.latitude <= 90 &&
  point.longitude >= -180 &&
  point.longitude <= 180;

/**
 * Great-circle distance between two points, in kilometres.
 *
 * `Math.min(1, ...)` guards the arcsine: floating-point error can push the term a hair
 * above 1 for two identical points, and `Math.asin` of that is NaN.
 */
export const haversineKm = (from: Coordinates, to: Coordinates): number => {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);

  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(fromLat) * Math.cos(toLat) * Math.sin(deltaLon / 2) ** 2;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));

  return EARTH_RADIUS_KM * c;
};

/**
 * The distance and duration a quote is built from.
 *
 * The single place the booking module asks "how far is it". A routing provider would be
 * introduced by making this async and returning `source: 'ROUTE_PROVIDER'`; nothing that
 * calls it would otherwise change.
 */
export const estimateTripDistance = (from: Coordinates, to: Coordinates): DistanceEstimate => {
  const distanceKm = Math.round(haversineKm(from, to) * 100) / 100;
  const drivingMinutes = ((distanceKm * ROAD_DETOUR_FACTOR) / ASSUMED_AVERAGE_SPEED_KMH) * 60;

  return {
    distanceKm,
    durationMinutes: Math.max(1, Math.round(drivingMinutes + FIXED_TRIP_OVERHEAD_MINUTES)),
    source: 'HAVERSINE',
  };
};
