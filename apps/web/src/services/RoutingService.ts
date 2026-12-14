import type { ICoordinates } from '@taxi/shared';
import axios, { type AxiosInstance } from 'axios';
import { injectable } from 'inversify';
import { env } from '@/config/env';
import type IRoutingService from './interfaces/IRoutingService';
import type { RoadRoute } from './interfaces/IRoutingService';

interface OsrmRoute {
  distance: number; // metres
  duration: number; // seconds
  geometry: { coordinates: [number, number][] }; // [lon, lat]
}

interface OsrmResponse {
  code: string;
  routes?: OsrmRoute[];
}

const toRoadRoute = (route: OsrmRoute): RoadRoute => ({
  points: route.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]),
  distanceKm: route.distance / 1000,
  durationMin: route.duration / 60,
});

/**
 * Road directions via OSRM (OpenStreetMap's routing engine).
 * Talks to an external host, so it owns its axios instance instead of IHttpService.
 */
@injectable()
export default class RoutingService implements IRoutingService {
  private readonly router: AxiosInstance;

  constructor(router = axios.create({ baseURL: env.routerUrl, timeout: 8_000 })) {
    this.router = router;
  }

  async routes(pickup: ICoordinates, dropoff: ICoordinates): Promise<RoadRoute[]> {
    try {
      const path = `${pickup.longitude},${pickup.latitude};${dropoff.longitude},${dropoff.latitude}`;
      const { data } = await this.router.get<OsrmResponse>(`/route/v1/driving/${path}`, {
        params: { alternatives: true, overview: 'full', geometries: 'geojson' },
      });
      if (data.code !== 'Ok' || !data.routes?.length) return [];
      return data.routes.map(toRoadRoute);
    } catch {
      return [];
    }
  }
}
