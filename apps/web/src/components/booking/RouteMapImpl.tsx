'use client';

import type { ICoordinates } from '@taxi/shared';
import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { INDIA_VIEW } from '@/config/env';
import { useRoadRoutes } from '@/hooks/service-hooks/useRoutingService';
import { useUserLocation } from '@/hooks/useUserLocation';
import { cn } from '@/lib/utils';

/** Street-level zoom used when centring on a known point. */
const USER_ZOOM = 13;

const pin = (color: string, label: string) =>
  L.divIcon({
    className: 'map-pin',
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center">
        <div style="background:${color};color:#0F172A;font:700 12px 'Plus Jakarta Sans',sans-serif;width:32px;height:32px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,.35)">${label}</div>
        <div style="width:3px;height:10px;background:#0F172A;border-radius:2px;margin-top:-1px"></div>
      </div>`,
  });

const pickupIcon = pin('#FFC21F', 'A');
const dropoffIcon = pin('#34D399', 'B');

/** The live car. Rotated to the reported heading when the device supplies one. */
const carIcon = (heading: number | null) =>
  L.divIcon({
    className: 'map-car',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `
      <div style="position:relative;width:40px;height:40px">
        <span style="position:absolute;inset:0;border-radius:999px;background:rgba(37,99,235,.25);animation:swiftcab-pulse 1.8s ease-out infinite"></span>
        <span style="position:absolute;inset:6px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:#2563EB;border:3px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,.35);transform:rotate(${heading ?? 0}deg)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2 4 21l8-4 8 4z"/></svg>
        </span>
      </div>`,
  });

const toLatLng = (p: ICoordinates): [number, number] => [p.latitude, p.longitude];

function ClickHandler({ onClick }: { onClick: (p: ICoordinates) => void }) {
  useMapEvents({
    click: (e) => onClick({ latitude: e.latlng.lat, longitude: e.latlng.lng }),
  });
  return null;
}

function FitToPoints({
  points,
  routeLatLngs,
}: {
  points: ICoordinates[];
  routeLatLngs: [number, number][] | null;
}) {
  const map = useMap();
  const key =
    points.map((p) => `${p.latitude},${p.longitude}`).join('|') +
    (routeLatLngs ? `|route:${routeLatLngs.length}` : '');
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.flyTo(toLatLng(points[0]), Math.max(map.getZoom(), 14), { duration: 0.6 });
    } else {
      // Fit the whole road route when we have one, so no turn is cut off.
      const latlngs = routeLatLngs && routeLatLngs.length >= 2 ? routeLatLngs : points.map(toLatLng);
      map.flyToBounds(L.latLngBounds(latlngs), { padding: [48, 48], duration: 0.6 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

/** Moves the map to the user's location once it is known, unless a point is already chosen. */
function CenterOnUser({ location, hasPoints }: { location: ICoordinates | null; hasPoints: boolean }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!location || hasPoints || done.current) return;
    done.current = true;
    map.flyTo(toLatLng(location), USER_ZOOM, { duration: 0.6 });
  }, [location, hasPoints, map]);
  return null;
}

interface RouteMapProps {
  pickup?: ICoordinates | null;
  dropoff?: ICoordinates | null;
  /** The driver's live position, when a ride is under way and they are sharing it. */
  driver?: (ICoordinates & { heading?: number | null }) | null;
  onMapClick?: (point: ICoordinates) => void;
  className?: string;
}

export function RouteMap({ pickup, dropoff, driver, onMapClick, className }: RouteMapProps) {
  const points = useMemo(
    () => [pickup, dropoff].filter((p): p is ICoordinates => !!p),
    [pickup, dropoff],
  );
  const { location } = useUserLocation();

  // Road directions (OSRM): best route first, alternatives after.
  // While loading or when routing is unavailable, fall back to a straight dashed line.
  const roadRoutes = useRoadRoutes(pickup, dropoff);
  const routes = roadRoutes.data ?? [];
  const primary = routes[0];
  const alternatives = routes.slice(1);

  // Pickup → user's location → whole of India (no default city).
  const start = pickup ?? location;

  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-ink-100', className)}>
      <MapContainer
        center={toLatLng(start ?? INDIA_VIEW.center)}
        zoom={start ? USER_ZOOM : INDIA_VIEW.zoom}
        scrollWheelZoom
        className="h-full w-full"
        style={{ minHeight: 280 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {onMapClick && <ClickHandler onClick={onMapClick} />}
        <FitToPoints points={points} routeLatLngs={primary ? primary.points : null} />
        <CenterOnUser location={location} hasPoints={points.length > 0} />
        {pickup && <Marker position={toLatLng(pickup)} icon={pickupIcon} />}
        {dropoff && <Marker position={toLatLng(dropoff)} icon={dropoffIcon} />}
        {driver && (
          // Keyed on the position so Leaflet redraws the rotation as the car turns.
          <Marker
            key={`car-${driver.latitude},${driver.longitude},${driver.heading ?? 0}`}
            position={toLatLng(driver)}
            icon={carIcon(driver.heading ?? null)}
            zIndexOffset={1000}
          />
        )}
        {/* Alternative road routes, drawn under the primary one. */}
        {pickup &&
          dropoff &&
          alternatives.map((route, i) => (
            <Polyline
              key={`alt-${i}-${route.points.length}`}
              positions={route.points}
              pathOptions={{ color: '#64708C', weight: 4, opacity: 0.5, dashArray: '2 8' }}
            />
          ))}
        {/* Best road route — solid, on top. */}
        {pickup && dropoff && primary && (
          <Polyline
            positions={primary.points}
            pathOptions={{ color: '#0F172A', weight: 5, opacity: 0.9 }}
          />
        )}
        {/* No road route (yet): the original straight dashed line. */}
        {pickup && dropoff && !primary && (
          <Polyline
            positions={[toLatLng(pickup), toLatLng(dropoff)]}
            pathOptions={{ color: '#0F172A', weight: 4, dashArray: '8 10', opacity: 0.8 }}
          />
        )}
      </MapContainer>
    </div>
  );
}
