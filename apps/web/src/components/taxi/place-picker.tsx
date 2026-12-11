'use client';

import { cn } from '@/lib/utils';
import { Crosshair, Loader2, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDebounce } from 'use-debounce';

export interface PlacePoint {
  address: string;
  latitude: number;
  longitude: number;
}

interface Suggestion {
  eLoc: string | null;
  placeName: string;
  placeAddress: string;
  latitude: number | null;
  longitude: number | null;
}

/**
 * An address box with place suggestions, for the rider's own booking screen.
 *
 * Unlike the dispatcher's version, a rider must end up with coordinates: the fare is
 * computed from them, so an address with no point is not a booking we can price. The field
 * therefore clears its point whenever the text is edited, and the parent is handed `null`
 * until a real suggestion is picked - it is better to withhold the Book button than to
 * quote a trip from the last address the rider happened to tap.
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
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  /** Set once the proxy answers 503: no key configured, so stop asking and stop promising. */
  const [unavailable, setUnavailable] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep the box in step when the parent sets a point itself (swap, or "use my location").
  useEffect(() => {
    setText(value?.address ?? '');
  }, [value?.address]);

  useEffect(() => {
    if (!open) return;
    const onClickAway = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickAway);
    return () => document.removeEventListener('mousedown', onClickAway);
  }, [open]);

  useEffect(() => {
    const query = debounced.trim();
    if (unavailable || query.length < 3 || query === value?.address) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const params = new URLSearchParams({ query });
    if (near) params.set('location', `${near.latitude},${near.longitude}`);

    fetch(`/api/mappls/autosuggest?${params.toString()}`)
      .then(async (response) => {
        if (response.status === 503) {
          setUnavailable(true);
          return { data: [] as Suggestion[] };
        }
        return (await response.json()) as { data: Suggestion[] };
      })
      .then((body) => {
        if (cancelled) return;
        setSuggestions(body.data ?? []);
        setOpen(true);
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, near, unavailable, value?.address]);

  const choose = (suggestion: Suggestion) => {
    if (suggestion.latitude == null || suggestion.longitude == null) return;
    const address = [suggestion.placeName, suggestion.placeAddress].filter(Boolean).join(', ');
    setText(address);
    setSuggestions([]);
    setOpen(false);
    onChange({ address, latitude: suggestion.latitude, longitude: suggestion.longitude });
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
            // Editing the text invalidates the point it came from.
            if (value) onChange(null);
          }}
          className="h-12 w-full border-0 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
        />
        {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-400" /> : null}
        {text && !loading ? (
          <button
            type="button"
            onClick={() => {
              setText('');
              onChange(null);
              setSuggestions([]);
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
                onClick={() => choose(suggestion)}
                disabled={suggestion.latitude == null}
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
    </div>
  );
}
