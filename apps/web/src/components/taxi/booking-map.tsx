'use client';

import type { PlacePoint } from '@/components/taxi/place-picker';
import config from '@/config';
import { useRoadRoute } from '@/hooks/service-hooks/useMapService';
import { GeoPointDto } from '@cms/types';
import { Clock3, Route as RouteIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    mappls?: any;
  }
}

/*
 * Roughly all of India, for before any point is chosen. Centres are passed as {lat, lng}
 * objects everywhere: Mappls' array form is [lat, lng] - the opposite of GeoJSON's order -
 * and a swapped pair points the camera at the Arctic while the markers sit in India, which
 * looks exactly like "the map ignores my selection". The object form cannot be swapped.
 */
const DEFAULT_CENTER = { lat: 20.59, lng: 78.96 };
const DEFAULT_ZOOM = 5;

/** One well-known id for the route's MapLibre source and layer. */
const ROUTE_LAYER = 'booking-route';

/**
 * The booking screen's map: pickup and drop markers, and the driven route between them.
 *
 * It is a picture, not an input. Pricing runs server-side from the coordinates the pickers
 * chose; the road distance and ETA shown here are read from our `/api/mappls/route` proxy
 * purely so the rider can see the trip. If the map key is not configured the component
 * renders nothing and the booking flow is exactly what it was without it.
 *
 * The Mappls SDK key in the script URL is the browser-safe map key (`NEXT_PUBLIC_...`), not
 * the REST key - that one never leaves the server (see src/lib/mappls.ts).
 */
export function BookingMap({
  pickup,
  drop,
  here,
  className,
}: {
  pickup: PlacePoint | null;
  drop: PlacePoint | null;
  /** The rider's own position, when the browser has shared it: a dot, and the centre until a point is picked. */
  here?: GeoPointDto | null;
  className?: string;
}) {
  const mapRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const dropMarkerRef = useRef<any>(null);
  const hereMarkerRef = useRef<any>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const routeQuery = useRoadRoute(pickup, drop);
  const route = pickup && drop ? (routeQuery.data ?? null) : null;

  // Injected by hand rather than with next/script: the SDK is only wanted on this screen,
  // and injecting lets a second mount reuse the tag instead of adding another.
  useEffect(() => {
    if (!config.mapplsMapKey) return;
    if (window.mappls) {
      setSdkReady(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-mappls-sdk]');
    if (existing) {
      existing.addEventListener('load', () => setSdkReady(true), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = `https://sdk.mappls.com/map/sdk/web?v=3.0&access_token=${encodeURIComponent(config.mapplsMapKey)}`;
    script.async = true;
    script.dataset.mapplsSdk = 'true';
    script.addEventListener('load', () => setSdkReady(true), { once: true });
    document.body.appendChild(script);
    // The tag stays when the screen unmounts: the SDK is a singleton and reloading it fights itself.
  }, []);

  const removeMarker = (markerRef: { current: any }) => {
    try {
      markerRef.current?.remove?.();
    } catch {
      // A marker the SDK already dropped is fine; the ref is cleared either way.
    }
    markerRef.current = null;
  };

  const clearRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    try {
      if (map.getLayer?.(ROUTE_LAYER)) map.removeLayer(ROUTE_LAYER);
      if (map.getSource?.(ROUTE_LAYER)) map.removeSource(ROUTE_LAYER);
    } catch {
      // Same stance as markers: clearing a layer that is already gone is not an error.
    }
  };

  // The SDK initialises against a DOM id; a short delay after onLoad matches how the SDK
  // finishes wiring itself up (initialising synchronously in onLoad intermittently fails).
  useEffect(() => {
    if (!sdkReady || mapRef.current) return;
    const timer = window.setTimeout(() => {
      if (!window.mappls || !document.getElementById('booking-map')) return;
      try {
        const map = new window.mappls.Map('booking-map', { center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM });
        mapRef.current = map;
        // Markers added before the style has loaded vanish; wait for the map's own signal,
        // with a timeout in case this SDK build never fires it.
        const markReady = () => setMapReady(true);
        if (typeof map.addListener === 'function') map.addListener('load', markReady);
        window.setTimeout(markReady, 2500);
      } catch {
        // A map that cannot initialise (bad key, blocked script) just stays a grey panel;
        // booking does not depend on it.
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [sdkReady]);

  // Markers follow the pickers.
  useEffect(() => {
    if (!mapReady || !window.mappls) return;
    removeMarker(pickupMarkerRef);
    if (pickup) {
      try {
        pickupMarkerRef.current = new window.mappls.Marker({ map: mapRef.current, position: { lat: pickup.latitude, lng: pickup.longitude } });
        if (!drop) {
          mapRef.current?.setCenter?.({ lat: pickup.latitude, lng: pickup.longitude });
          mapRef.current?.setZoom?.(14);
        }
      } catch {
        /* the marker is decoration; a failure must not break the form */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickup?.latitude, pickup?.longitude]);

  useEffect(() => {
    if (!mapReady || !window.mappls) return;
    removeMarker(dropMarkerRef);
    if (drop) {
      try {
        dropMarkerRef.current = new window.mappls.Marker({ map: mapRef.current, position: { lat: drop.latitude, lng: drop.longitude } });
        if (!pickup) {
          mapRef.current?.setCenter?.({ lat: drop.latitude, lng: drop.longitude });
          mapRef.current?.setZoom?.(14);
        }
      } catch {
        /* as above */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, drop?.latitude, drop?.longitude]);

  // The rider's own position: just a marker, and the centre while no point is picked yet.
  useEffect(() => {
    if (!mapReady || !window.mappls) return;
    removeMarker(hereMarkerRef);
    if (here) {
      try {
        hereMarkerRef.current = new window.mappls.Marker({ map: mapRef.current, position: { lat: here.latitude, lng: here.longitude } });
        if (!pickup && !drop) {
          mapRef.current?.setCenter?.({ lat: here.latitude, lng: here.longitude });
          mapRef.current?.setZoom?.(14);
        }
      } catch {
        /* as above */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, here?.latitude, here?.longitude]);

  // The moment both ends are chosen, frame the trip - the route line refines the view when
  // it lands, but a slow or failed route lookup must not leave one end off-screen.
  useEffect(() => {
    if (!mapReady || !pickup || !drop) return;
    const map = mapRef.current;
    if (!map) return;
    try {
      // Plain midpoint-and-zoom; the route effect below reframes exactly once it has drawn.
      map.setCenter?.({ lat: (pickup.latitude + drop.latitude) / 2, lng: (pickup.longitude + drop.longitude) / 2 });
      map.setZoom?.(12);
    } catch {
      /* framing is best-effort; the markers themselves are already placed */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickup?.latitude, pickup?.longitude, drop?.latitude, drop?.longitude]);

  // Drawing follows the route query: useRoadRoute fetches (and caches, and cancels stale
  // requests); this effect only turns its answer into a line on the map.
  useEffect(() => {
    clearRoute();
    if (!mapReady || !route || !window.mappls?.addGeoJson || !mapRef.current) return;

    try {
      /*
       * Drawn with the underlying MapLibre source/layer API, not mappls.addGeoJson: probed
       * against the live SDK, addGeoJson paints nothing and its fitbounds flies the camera
       * to latitude ~85 (blank ocean). The raw API renders, and its fitBounds takes
       * [lng, lat] pairs - the same probe confirmed both.
       */
      const map = mapRef.current;
      map.addSource?.(ROUTE_LAYER, {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: route.coordinates }, properties: {} },
      });
      map.addLayer?.({
        id: ROUTE_LAYER,
        type: 'line',
        source: ROUTE_LAYER,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#102037', 'line-width': 5, 'line-opacity': 0.9 },
      });

      const longitudes = route.coordinates.map((position) => position[0]);
      const latitudes = route.coordinates.map((position) => position[1]);
      map.fitBounds?.(
        [
          [Math.min(...longitudes), Math.min(...latitudes)],
          [Math.max(...longitudes), Math.max(...latitudes)],
        ],
        { padding: 60, maxZoom: 15, duration: 700 }
      );
    } catch {
      // A failed route draw leaves the markers standing, which is still useful.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, route]);

  // No key, no map - and no half-rendered panel asking for one.
  if (!config.mapplsMapKey) return null;

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-2xl border border-ink-100 bg-card shadow-card">
        <div className="relative">
          <div id="booking-map" className="h-[420px] w-full bg-ink-50" />
          {route ? (
            <div className="pointer-events-none absolute left-3 top-3 flex gap-2">
              <span className="flex items-center gap-1.5 rounded-lg bg-ink-900/90 px-2.5 py-1.5 text-xs font-semibold text-white">
                <RouteIcon aria-hidden className="h-3.5 w-3.5" />
                {route.distanceKm} km by road
              </span>
              <span className="flex items-center gap-1.5 rounded-lg bg-ink-900/90 px-2.5 py-1.5 text-xs font-semibold text-white">
                <Clock3 aria-hidden className="h-3.5 w-3.5" />
                about {route.durationMinutes} min
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
