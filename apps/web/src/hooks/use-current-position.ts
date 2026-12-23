'use client';

import type { GeoPointDto } from '@cms/types';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The browser's own "where am I" - one place, so every screen that asks gets the same
 * answer, the same words when it fails, and the same promise not to nag.
 *
 * Geolocation is a permission, not an API call: the first `getCurrentPosition` is what
 * raises the browser's prompt, and a visitor who dismisses it has denied it for the whole
 * origin. So this hook never asks twice on its own - `auto` fires exactly one request per
 * mount, and only after the Permissions API has confirmed the answer is not already "no".
 * Everything after that is the visitor's choice, through `request`.
 */

export type LocateStatus =
  /** Not asked yet. */
  | 'idle'
  /** The prompt is up, or the device is working out where it is. */
  | 'locating'
  /** `position` holds a fix. */
  | 'ready'
  /** The visitor said no, or the browser is remembering that they did. */
  | 'denied'
  /** Asked and allowed, but the device could not produce a fix (indoors, no GPS, timed out). */
  | 'unavailable'
  /** No geolocation here at all - an old browser, or a page served over plain http. */
  | 'unsupported';

/**
 * What to tell the visitor, per status - as a catalogue key, not a sentence, because the
 * screens that show it are read in English and in Hindi. `null` means say nothing: nothing
 * has been asked yet, or it worked.
 */
export const LOCATE_MESSAGE_KEY: Record<LocateStatus, string | null> = {
  idle: null,
  locating: 'home.locate.locating',
  denied: 'home.locate.denied',
  unavailable: 'home.locate.unavailable',
  unsupported: 'home.locate.unsupported',
  ready: null,
};

/**
 * Geolocation is only handed out in a secure context, so an http page would sit on a prompt
 * that never resolves. Localhost counts as secure, which is why development still works.
 */
const isAvailable = () => typeof navigator !== 'undefined' && 'geolocation' in navigator && window.isSecureContext;

/** The spec's numeric codes, as the words the rest of the app reasons in. */
const statusForError = (error: GeolocationPositionError): LocateStatus => (error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');

const OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  // Long enough for a cold GPS fix, short enough that the button stops spinning.
  timeout: 10_000,
  // A fix from the last minute is a cab ride's worth of accurate and arrives instantly.
  maximumAge: 60_000,
};

export function useCurrentPosition({ auto = false }: { auto?: boolean } = {}) {
  const [position, setPosition] = useState<GeoPointDto | null>(null);
  const [status, setStatus] = useState<LocateStatus>('idle');

  // The component can unmount while the prompt is still up; the callbacks must not
  // setState afterwards, and in development StrictMode mounts twice, which would
  // otherwise fire two requests and leave the second one's prompt orphaned.
  const alive = useRef(true);
  const asked = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /**
   * Ask. Resolves with the fix, or null if it could not be had - so a click handler can act
   * on the answer directly instead of watching for it to appear in state.
   */
  const request = useCallback((): Promise<GeoPointDto | null> => {
    if (!isAvailable()) {
      setStatus('unsupported');
      return Promise.resolve(null);
    }

    setStatus('locating');
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (fix) => {
          const point = { latitude: fix.coords.latitude, longitude: fix.coords.longitude };
          if (alive.current) {
            setPosition(point);
            setStatus('ready');
          }
          resolve(point);
        },
        (error) => {
          if (alive.current) setStatus(statusForError(error));
          resolve(null);
        },
        OPTIONS
      );
    });
  }, []);

  useEffect(() => {
    if (!auto || asked.current) return;
    asked.current = true;

    if (!isAvailable()) {
      setStatus('unsupported');
      return;
    }

    void (async () => {
      // Firefox and Safari have shipped `permissions` for years, but it is still optional;
      // without it the only way to learn the state is to ask, which is what the else does.
      try {
        const permission = await navigator.permissions?.query({ name: 'geolocation' });
        // Already refused: asking again raises nothing, so say so rather than spin.
        if (permission?.state === 'denied') {
          if (alive.current) setStatus('denied');
          return;
        }
      } catch {
        // No Permissions API, or it refused the query. Fall through and just ask.
      }
      await request();
    })();
  }, [auto, request]);

  return { position, status, request };
}
