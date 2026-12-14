const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';

/**
 * The socket lives on the API's host, not under its `/api/v1` prefix, so by
 * default we take just the origin of the REST URL. Override it only when the
 * socket is served from somewhere else.
 */
const socketOrigin = (): string => {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) return process.env.NEXT_PUBLIC_SOCKET_URL;
  try {
    return new URL(API_URL).origin;
  } catch {
    return 'http://localhost:5000';
  }
};

export const env = {
  apiUrl: API_URL,
  socketUrl: socketOrigin(),
  currency: process.env.NEXT_PUBLIC_CURRENCY ?? 'INR',
  locale: process.env.NEXT_PUBLIC_LOCALE ?? 'en-IN',
  geocoderUrl: process.env.NEXT_PUBLIC_GEOCODER_URL ?? 'https://nominatim.openstreetmap.org',
  /** OSRM server for road directions shown on the map. */
  routerUrl: process.env.NEXT_PUBLIC_ROUTER_URL ?? 'https://router.project-osrm.org',
  /** ISO country codes (comma-separated) that place search is limited to. Empty = worldwide. */
  geocoderCountries: (process.env.NEXT_PUBLIC_GEOCODER_COUNTRIES ?? 'in').trim(),
} as const;

/**
 * Whole-country view used only when the user's location is unknown.
 * Not a "home city" — maps centre on the user's location whenever the browser shares it.
 */
export const INDIA_VIEW = {
  center: { latitude: 22.59, longitude: 78.96 },
  zoom: 5,
} as const;
