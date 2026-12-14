import type { ICoordinates } from '@taxi/shared';
import { useEffect, useState } from 'react';

export type UserLocationStatus = 'pending' | 'granted' | 'denied' | 'unavailable';

interface UserLocationState {
  location: ICoordinates | null;
  status: UserLocationStatus;
}

/** One request per page load, shared by every component — the browser asks only once. */
let request: Promise<UserLocationState> | null = null;

function requestLocation(): Promise<UserLocationState> {
  if (!request) {
    request = new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        resolve({ location: null, status: 'unavailable' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) =>
          resolve({
            location: { latitude: coords.latitude, longitude: coords.longitude },
            status: 'granted',
          }),
        (err) =>
          resolve({
            location: null,
            status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable',
          }),
        // Only the rough area is needed to centre maps and rank nearby places.
        { enableHighAccuracy: false, maximumAge: 600_000, timeout: 8_000 },
      );
    });
  }
  return request;
}

/**
 * The user's approximate location, used to centre maps and prefer nearby search results.
 * Never fills a pickup by itself. `location` stays null when denied or unavailable.
 */
export function useUserLocation(): UserLocationState {
  const [state, setState] = useState<UserLocationState>({ location: null, status: 'pending' });

  useEffect(() => {
    let active = true;
    requestLocation().then((result) => {
      if (active) setState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
