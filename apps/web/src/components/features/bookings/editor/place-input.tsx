'use client';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { isMapUnavailable, usePlaceSuggestions, useResolveELoc } from '@/hooks/service-hooks/useMapService';
import { cn } from '@/lib/utils';
import { CreateBookingModel, MapplsSuggestionDto } from '@cms/types';
import { Loader2, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { useDebounce } from 'use-debounce';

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
 * Suggestions come without coordinates (Mappls returns only a place id), so picking one
 * resolves the point in a second lookup; until it lands the address simply has no pin,
 * which this form already treats as a legal state. All of it goes through MapService's
 * session-gated proxies: the REST key that signs the calls is billable and never reaches
 * the browser.
 */
export default function PlaceInput({ form, addressField, latField, lngField, label, placeholder }: PlaceInputProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery] = useDebounce(query, 400);
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const suggestionsQuery = usePlaceSuggestions(debouncedQuery);
  const resolve = useResolveELoc();

  const suggestions = suggestionsQuery.data ?? [];
  const unavailable = isMapUnavailable(suggestionsQuery.error);
  const loading = suggestionsQuery.isFetching || resolve.isPending;

  const latitude = form.watch(latField);
  const longitude = form.watch(lngField);
  const hasPoint = latitude != null && longitude != null;

  // Fresh results open the list.
  useEffect(() => {
    if (suggestionsQuery.data) setOpen(suggestionsQuery.data.length > 0);
  }, [suggestionsQuery.data]);

  // A click anywhere else closes the list; without this it stays open behind the next field.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const choose = async (place: MapplsSuggestionDto) => {
    const address = [place.placeName, place.placeAddress].filter(Boolean).join(', ');
    form.setValue(addressField, address, { shouldDirty: true, shouldValidate: true });
    setQuery('');
    setOpen(false);

    let point = place.latitude != null && place.longitude != null ? { latitude: place.latitude, longitude: place.longitude } : null;
    if (!point && place.eLoc) {
      try {
        point = await resolve.mutateAsync(place.eLoc);
      } catch {
        // No pin, then. The address text stands, which is the fallback that always works
        // for a dispatcher; the "Pinned" chip simply does not appear.
        point = null;
      }
    }

    form.setValue(latField, point?.latitude ?? null, { shouldDirty: true });
    form.setValue(lngField, point?.longitude ?? null, { shouldDirty: true });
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
            {unavailable ? <p className="text-[11px] text-muted-foreground">Place search is not configured; type the address in full.</p> : null}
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
                onClick={() => void choose(place)}
                className={cn(
                  'flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent',
                  !place.eLoc && place.latitude == null && 'opacity-70'
                )}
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
