import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { MapLookupError } from '@/services/interfaces/IMapService';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { GeoPointDto } from '@cms/types';
import { useMutation, useQuery } from '@tanstack/react-query';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

/** True when the proxy said 503: no Mappls key configured, so stop asking and stop promising. */
export const isMapUnavailable = (error: unknown): boolean => error instanceof MapLookupError && error.status === 503;

/**
 * Suggestions for an address box. The component debounces the text; this caches per query
 * (so backspacing replays from cache), passes React Query's abort signal through so a
 * superseded keystroke cancels its request, and never retries - a rider mid-typing wants
 * the next keystroke's answer, not the last one's second attempt.
 */
const usePlaceSuggestions = (query: string, near?: GeoPointDto | null) => {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['MapService.autosuggest', trimmed, near?.latitude ?? null, near?.longitude ?? null],
    queryFn: ({ signal }) => unitOfService.MapService.autosuggest(trimmed, near, signal),
    enabled: trimmed.length >= 3,
    staleTime: 60_000,
    retry: false,
  });
};

/** The coordinates behind a chosen suggestion's eLoc - called once per selection. */
const useResolveELoc = () => {
  return useMutation({
    mutationFn: (eloc: string) => unitOfService.MapService.resolveELoc(eloc),
  });
};

/**
 * The driven route between two chosen points, for the booking map. Informational only:
 * the fare pipeline never reads this - quotes come from the API's own estimate.
 */
const useRoadRoute = (from: GeoPointDto | null, to: GeoPointDto | null) => {
  return useQuery({
    queryKey: ['MapService.route', from?.latitude, from?.longitude, to?.latitude, to?.longitude],
    queryFn: ({ signal }) => unitOfService.MapService.route(from as GeoPointDto, to as GeoPointDto, signal),
    enabled: !!from && !!to,
    staleTime: 5 * 60_000,
    retry: false,
  });
};

export { usePlaceSuggestions, useResolveELoc, useRoadRoute };
