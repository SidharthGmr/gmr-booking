import type { ICoordinates, LocationInputDto } from '@taxi/shared';
import { Crosshair, Loader2, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePlaceSearch } from '@/hooks/service-hooks/useGeocodingService';
import { cn } from '@/lib/utils';

interface LocationSearchFieldProps {
  label: string;
  marker: 'A' | 'B';
  value: LocationInputDto | null;
  onChange: (value: LocationInputDto | null) => void;
  onFocus?: () => void;
  isActive?: boolean;
  near?: ICoordinates;
  placeholder?: string;
  onUseMyLocation?: () => void;
  locating?: boolean;
  /** Called with the raw text as the user types (lets callers accept free-text addresses). */
  onQueryChange?: (text: string) => void;
}

export function LocationSearchField({
  label,
  marker,
  value,
  onChange,
  onFocus,
  isActive,
  near,
  placeholder,
  onUseMyLocation,
  locating,
  onQueryChange,
}: LocationSearchFieldProps) {
  const [query, setQuery] = useState(value?.address ?? '');
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { data: results, isFetching } = usePlaceSearch(open ? query : '', near);

  // Keep the text in sync when the value is set from the map.
  useEffect(() => {
    setQuery(value?.address ?? '');
  }, [value?.address]);

  useEffect(() => {
    const onClickAway = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickAway);
    return () => document.removeEventListener('mousedown', onClickAway);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <label className="label">{label}</label>
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl border bg-white px-3 transition',
          isActive ? 'border-brand-400 ring-4 ring-brand-100' : 'border-ink-200',
        )}
      >
        <span
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
            marker === 'A' ? 'bg-brand-400 text-ink-900' : 'bg-emerald-400 text-ink-900',
          )}
        >
          {marker}
        </span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            onQueryChange?.(e.target.value);
          }}
          onFocus={() => {
            onFocus?.();
            setOpen(true);
          }}
          placeholder={placeholder}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-400"
          aria-label={label}
          autoComplete="off"
        />
        {isFetching && <Loader2 className="h-4 w-4 animate-spin text-ink-400" />}
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setQuery('');
            }}
            className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            aria-label={`Clear ${label}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {onUseMyLocation && (
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={locating}
            className="rounded-md p-1 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            aria-label="Use my current location"
            title="Use my current location"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
          </button>
        )}
      </div>

      {open && query.trim().length >= 3 && (results?.length ?? 0) > 0 && (
        <ul className="absolute z-[500] mt-1.5 max-h-72 w-full overflow-auto rounded-xl border border-ink-100 bg-white py-1 shadow-lift">
          {results!.map((place) => (
            <li key={`${place.latitude},${place.longitude}`}>
              <button
                type="button"
                className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-ink-50"
                onClick={() => {
                  onChange(place);
                  setOpen(false);
                }}
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <span className="line-clamp-2 text-ink-700">{place.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
