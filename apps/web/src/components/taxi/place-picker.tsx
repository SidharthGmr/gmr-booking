'use client';

import { isMapUnavailable, usePlaceSuggestions, useResolveELoc } from '@/hooks/service-hooks/useMapService';
import { cn } from '@/lib/utils';
import { MapplsSuggestionDto } from '@cms/types';
import { Crosshair, Loader2, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDebounce } from 'use-debounce';

export interface PlacePoint {
  address: string;
  latitude: number;
  longitude: number;
}

/**
 * An address box with place suggestions, for the rider's own booking screen.
 *
 * Unlike the dispatcher's version, a rider must end up with coordinates: the fare is
 * computed from them, so an address with no point is not a booking we can price. The field
 * therefore clears its point whenever the text is edited, and the parent is handed `null`
 * until a real suggestion is picked - it is better to withhold the Book button than to
 * quote a trip from the last address the rider happened to tap.
 *
 * Mappls' search returns suggestions without coordinates, only a place id (eLoc), so
 * choosing one costs a second lookup to pin the point; the parent stays `null` until that
 * lookup lands, which keeps the no-point-no-booking rule intact.
 */
export function PlacePicker({
  label,
  marker,
  value,
  onChange,
  placeholder,
  near,
  onUseMyLocation,
  locating,
}: {
  label: string;
  marker: 'A' | 'B';
  value: PlacePoint | null;
  onChange: (point: PlacePoint | null) => void;
  placeholder?: string;
  /** Biases results towards this point, so "station" means the one nearby. */
  near?: { latitude: number; longitude: number } | null;
  onUseMyLocation?: () => void;
  locating?: boolean;
}) {
  const [text, setText] = useState(value?.address ?? '');
  const [debounced] = useDebounce(text, 400);
  const [open, setOpen] = useState(false);
  const [chooseError, setChooseError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // A query equal to the committed address is the box re-showing what was picked, not a search.
  const query = debounced.trim() === value?.address ? '' : debounced;
  const suggestionsQuery = usePlaceSuggestions(query, near);
  const resolve = useResolveELoc();

  const suggestions = suggestionsQuery.data ?? [];
  const unavailable = isMapUnavailable(suggestionsQuery.error);
  const busy = suggestionsQuery.isFetching || resolve.isPending;

  // Keep the box in step when the parent sets a point itself (swap, or "use my location").
  useEffect(() => {
    setText(value?.address ?? '');
  }, [value?.address]);

  // Fresh results open the list.
  useEffect(() => {
    if (suggestionsQuery.data) setOpen(true);
  }, [suggestionsQuery.data]);

  useEffect(() => {
    if (!open) return;
    const onClickAway = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickAway);
    return () => document.removeEventListener('mousedown', onClickAway);
  }, [open]);

  const choose = async (suggestion: MapplsSuggestionDto) => {
    const address = [suggestion.placeName, suggestion.placeAddress].filter(Boolean).join(', ');
    setText(address);
    setOpen(false);
    setChooseError(null);

    if (suggestion.latitude != null && suggestion.longitude != null) {
      onChange({ address, latitude: suggestion.latitude, longitude: suggestion.longitude });
      return;
    }

    if (!suggestion.eLoc) {
      setChooseError('That place has no location attached. Pick another suggestion.');
      return;
    }

    try {
      const point = await resolve.mutateAsync(suggestion.eLoc);
      onChange({ address, latitude: point.latitude, longitude: point.longitude });
    } catch {
      setChooseError('We could not pin that place on the map. Pick another suggestion.');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 block text-sm font-semibold text-ink-800">{label}</label>
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl border bg-white px-3 transition',
          value ? 'border-ink-200' : 'border-ink-200',
          'focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-200'
        )}
      >
        <span
          aria-hidden
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
            marker === 'A' ? 'bg-ink-900 text-white' : 'bg-brand-400 text-ink-900'
          )}
        >
          {marker}
        </span>
        <input
          value={text}
          placeholder={placeholder}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onChange={(event) => {
            setText(event.target.value);
            setChooseError(null);
            // Editing the text invalidates the point it came from.
            if (value) onChange(null);
          }}
          className="h-12 w-full border-0 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
        />
        {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-400" /> : null}
        {text && !busy ? (
          <button
            type="button"
            onClick={() => {
              setText('');
              onChange(null);
              setOpen(false);
              setChooseError(null);
            }}
            className="shrink-0 rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            aria-label={`Clear ${label.toLowerCase()}`}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
        {onUseMyLocation ? (
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={locating}
            className="shrink-0 rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700 disabled:opacity-50"
            aria-label="Use my current location"
            title="Use my current location"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
          </button>
        ) : null}
      </div>

      {open && suggestions.length > 0 ? (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-ink-100 bg-white py-1 shadow-lift">
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.eLoc ?? 'place'}-${index}`}>
              <button
                type="button"
                onClick={() => void choose(suggestion)}
                disabled={suggestion.eLoc == null && suggestion.latitude == null}
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-ink-50 disabled:opacity-50"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink-900">{suggestion.placeName}</span>
                  <span className="block truncate text-xs text-ink-500">{suggestion.placeAddress}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Honest, not reassuring: without coordinates there is no distance, so there is no
          fare, so there is no booking. Saying "type it in full" would invite a rider to
          fill the box and then find the button still dead. */}
      {unavailable ? (
        <p className="mt-1 text-xs text-amber-700">Address search is unavailable right now, so online booking is off. Please call us to book.</p>
      ) : null}
      {chooseError ? <p className="mt-1 text-xs text-amber-700">{chooseError}</p> : null}
    </div>
  );
}
