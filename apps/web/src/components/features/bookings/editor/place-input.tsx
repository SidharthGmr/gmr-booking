'use client';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CreateBookingModel } from '@cms/types';
import { Loader2, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { useDebounce } from 'use-debounce';

export interface MapplsPlaceSuggestion {
  eLoc: string | null;
  placeName: string;
  placeAddress: string;
  latitude: number | null;
  longitude: number | null;
}

type AddressField = 'pickupAddress' | 'dropAddress';
type LatField = 'pickupLatitude' | 'dropLatitude';
type LngField = 'pickupLongitude' | 'dropLongitude';

interface PlaceInputProps {
  form: UseFormReturn<CreateBookingModel>;
  addressField: AddressField;
  latField: LatField;
  lngField: LngField;
  label: string;
  placeholder?: string;
}

/**
 * An address box with Mappls place suggestions behind it.
 *
 * The address itself stays free text — a dispatcher taking a call must be able to type
 * "behind the old post office" and move on. Picking a suggestion is what sets the
 * coordinates, and clearing them is explicit, because a stale lat/long attached to a
 * re-typed address would send the driver to the previous trip's pickup.
 *
 * Suggestions come from `/api/mappls/autosuggest`, a session-gated proxy: the REST key that
 * signs the call is billable and never reaches the browser.
 */
export default function PlaceInput({ form, addressField, latField, lngField, label, placeholder }: PlaceInputProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery] = useDebounce(query, 400);
  const [suggestions, setSuggestions] = useState<MapplsPlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  /** Set once the proxy answers 503: no key configured, so stop asking and stop promising. */
  const [unavailable, setUnavailable] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const latitude = form.watch(latField);
  const longitude = form.watch(lngField);
  const hasPoint = latitude != null && longitude != null;

  // A click anywhere else closes the list; without this it stays open behind the next field.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  useEffect(() => {
    const term = debouncedQuery.trim();
    if (unavailable || term.length < 3) {
      setSuggestions([]);
      return;
    }

    // A reply that lands after the next keystroke must not overwrite newer results.
    let cancelled = false;
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/mappls/autosuggest?query=${encodeURIComponent(term)}`, { signal: controller.signal });
        if (response.status === 503) {
          if (!cancelled) setUnavailable(true);
          return;
        }
        const payload = (await response.json()) as { data?: MapplsPlaceSuggestion[] };
        if (!cancelled) {
          setSuggestions(payload.data ?? []);
          setOpen((payload.data ?? []).length > 0);
        }
      } catch {
        // An aborted or failed lookup is not an error worth a toast: the box still takes
        // whatever the dispatcher types, which is the fallback that always works.
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedQuery, unavailable]);

  const choose = (place: MapplsPlaceSuggestion) => {
    const address = [place.placeName, place.placeAddress].filter(Boolean).join(', ');
    form.setValue(addressField, address, { shouldDirty: true, shouldValidate: true });
    form.setValue(latField, place.latitude, { shouldDirty: true });
    form.setValue(lngField, place.longitude, { shouldDirty: true });
    setQuery('');
    setSuggestions([]);
    setOpen(false);
  };

  const clearPoint = () => {
    form.setValue(latField, null, { shouldDirty: true });
    form.setValue(lngField, null, { shouldDirty: true });
  };

  return (
    <div ref={containerRef} className="relative">
      <FormField
        control={form.control}
        name={addressField}
        render={({ field }) => (
          <FormItem>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FormLabel>{label}</FormLabel>
              {hasPoint ? (
                <button
                  type="button"
                  onClick={clearPoint}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300"
                  title="Remove the pinned point"
                >
                  <MapPin className="h-3 w-3" />
                  Pinned
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
            <FormControl>
              <Textarea
                rows={2}
                placeholder={placeholder}
                {...field}
                value={field.value ?? ''}
                onChange={(event) => {
                  field.onChange(event);
                  setQuery(event.target.value);
                  // The typed text no longer describes the pinned point.
                  if (hasPoint) clearPoint();
                }}
                onFocus={() => suggestions.length > 0 && setOpen(true)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {loading && (
        <span className="pointer-events-none absolute right-3 top-9 text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        </span>
      )}

      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
          {suggestions.map((place, index) => (
            <li key={place.eLoc ?? `${place.placeName}-${index}`}>
              <button
                type="button"
                onClick={() => choose(place)}
                className={cn('flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent', !place.latitude && 'opacity-70')}
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{place.placeName}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{place.placeAddress}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
