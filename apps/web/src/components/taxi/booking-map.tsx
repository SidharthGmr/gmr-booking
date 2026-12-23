'use client';

import type { PlacePoint } from '@/components/taxi/place-picker';
import config from '@/config';
import { useRoadRoute } from '@/hooks/service-hooks/useMapService';
import { GeoPointDto } from '@cms/types';
import type { Map as LeafletMap, Marker as LeafletMarker, Polyline } from 'leaflet';
import { Clock3, Route as RouteIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import 'leaflet/dist/leaflet.css';

/**
 * Roughly all of India, for before any point is chosen.
 *
 * Leaflet takes [latitude, longitude] - the opposite order to GeoJSON, which is what the
 * route proxy returns. Every conversion between the two is funnelled through `toLatLng`
 * below rather than written inline, because a swapped pair puts the camera in the Arctic
 * while the markers sit in India, and that looks exactly like "the map ignored my pick".
 */
const DEFAULT_CENTER: [number, number] = [20.59, 78.96];
const DEFAULT_ZOOM = 5;

/** GeoJSON position ([lng, lat]) to a Leaflet LatLng tuple ([lat, lng]). */
const toLatLng = (position: [number, number]): [number, number] => [position[1], position[0]];

type Tone = 'pickup' | 'drop' | 'here';

/**
 * Markers are divIcons, not Leaflet's default image pin.
 *
 * The default icon resolves its PNG by a URL relative to the Leaflet CSS, which webpack
 * rewrites during the build - the classic "marker is a broken image" bug. HTML markers
 * sidestep it completely and let the A / B pins match the pickers they come from.
 */
const PIN_STYLE: Record<Tone, { background: string; color: string; label: string; ring: string }> = {
  pickup: { background: 'hsl(var(--ink-900))', color: '#ffffff', label: 'A', ring: 'hsl(var(--ink-900) / 0.25)' },
  drop: { background: 'hsl(var(--brand-400))', color: 'hsl(var(--ink-950))', label: 'B', ring: 'hsl(var(--brand-400) / 0.3)' },
  here: { background: '#2563eb', color: '#ffffff', label: '', ring: 'rgba(37,99,235,0.3)' },
};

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  // The Leaflet module itself, kept once it has loaded so the marker effects can use it.
  const leafletRef = useRef<typeof import('leaflet') | null>(null);
  const pickupMarkerRef = useRef<LeafletMarker | null>(null);
  const dropMarkerRef = useRef<LeafletMarker | null>(null);
  const hereMarkerRef = useRef<LeafletMarker | null>(null);
  const routeLineRef = useRef<Polyline | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const routeQuery = useRoadRoute(pickup, drop);
  const route = pickup && drop ? (routeQuery.data ?? null) : null;

  /*
   * Leaflet reads `window` as it loads, so it is imported here rather than at module scope:
   * this component is rendered inside a server-rendered page, and a top-level import would
   * break the build before the browser ever ran it.
   */
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        // The on-map credit is turned off at the owner's instruction. Note that attributing
        // OpenStreetMap is a condition of the default tile URL's licence, so whoever runs
        // this install is responsible for crediting the tile source another way - a line in
        // the page footer, or a provider whose terms do not require it (both NEXT_PUBLIC_MAP_TILE_URL
        // and NEXT_PUBLIC_MAP_TILE_ATTRIBUTION are env-driven, so swapping provider is config).
        attributionControl: false,
        // The map sits inside a scrolling booking form; wheel-zoom would swallow the scroll
        // that was meant for the page. The +/- control and pinch-zoom both still work.
        scrollWheelZoom: false,
      });

      L.tileLayer(config.mapTileUrl, { attribution: config.mapTileAttribution, maxZoom: 19 }).addTo(map);

      leafletRef.current = L;
      mapRef.current = map;
      setMapReady(true);
    })();

    return () => {
      cancelled = true;
      // Leaflet holds listeners on window and the container; unlike an SDK singleton this
      // instance belongs to the mount and must be torn down with it, or a remount stacks maps.
      mapRef.current?.remove();
      mapRef.current = null;
      leafletRef.current = null;
      pickupMarkerRef.current = null;
      dropMarkerRef.current = null;
      hereMarkerRef.current = null;
      routeLineRef.current = null;
      setMapReady(false);
    };
  }, []);

  /** Place or move one marker, creating it on first use and removing it when the point clears. */
  const syncMarker = (markerRef: { current: LeafletMarker | null }, point: { latitude: number; longitude: number } | null, tone: Tone) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (!point) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const position: [number, number] = [point.latitude, point.longitude];

    if (markerRef.current) {
      markerRef.current.setLatLng(position);
      return;
    }

    const style = PIN_STYLE[tone];
    const size = tone === 'here' ? 16 : 28;
    const icon = L.divIcon({
      className: '', // Leaflet's own class adds a white box behind the pin; this is our markup.
      html: `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${style.background};color:${style.color};font:700 11px/1 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 0 0 4px ${style.ring};">${style.label}</span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });

    markerRef.current = L.marker(position, { icon, keyboard: false }).addTo(map);
  };

  // Markers follow the pickers. Each runs on its own point so one changing does not redraw the others.
  useEffect(() => {
    if (!mapReady) return;
    syncMarker(pickupMarkerRef, pickup, 'pickup');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickup?.latitude, pickup?.longitude]);

  useEffect(() => {
    if (!mapReady) return;
    syncMarker(dropMarkerRef, drop, 'drop');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, drop?.latitude, drop?.longitude]);

  useEffect(() => {
    if (!mapReady) return;
    syncMarker(hereMarkerRef, here ?? null, 'here');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, here?.latitude, here?.longitude]);

  /*
   * Framing, in priority order: both ends, then whichever single point exists, then the
   * rider. Done in one effect rather than three so the rules cannot contradict each other -
   * the earlier split let "here" arrive late and yank the camera off a chosen pickup.
   *
   * The route effect below reframes to the drawn line once it lands; this runs first so a
   * slow or failed route lookup still never leaves one end off-screen.
   */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    if (pickup && drop) {
      map.fitBounds(
        L.latLngBounds([
          [pickup.latitude, pickup.longitude],
          [drop.latitude, drop.longitude],
        ]),
        { padding: [60, 60], maxZoom: 15 }
      );
      return;
    }

    const single = pickup ?? drop ?? here ?? null;
    if (single) map.setView([single.latitude, single.longitude], 14);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickup?.latitude, pickup?.longitude, drop?.latitude, drop?.longitude, here?.latitude, here?.longitude]);

  // Drawing follows the route query: useRoadRoute fetches (and caches, and cancels stale
  // requests); this effect only turns its answer into a line on the map.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    routeLineRef.current?.remove();
    routeLineRef.current = null;
    if (!route?.coordinates.length) return;

    const line = L.polyline(route.coordinates.map(toLatLng), {
      color: '#102037',
      weight: 5,
      opacity: 0.9,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(map);

    routeLineRef.current = line;
    map.fitBounds(line.getBounds(), { padding: [60, 60], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, route]);

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-2xl border border-ink-100 bg-card shadow-card">
        <div className="relative">
          {/* Leaflet measures the element it is given, so the height must be real CSS, not
              a class the map sets for itself. `z-0` keeps its panes under the pickers'
              suggestion dropdowns, which would otherwise be covered by the tile layer. */}
          <div ref={containerRef} className="z-0 h-[420px] w-full bg-ink-50" />
          {route ? (
            <div className="pointer-events-none absolute left-3 top-3 z-[500] flex gap-2">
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
