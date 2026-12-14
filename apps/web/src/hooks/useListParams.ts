import { useCallback, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

/**
 * Local state for list pages: page, debounced search and filters.
 * Any filter/search change resets to page 1.
 */
export function useListParams<F extends object>(initialFilters: F, limit = 10) {
  const [page, setPage] = useState(1);
  const [search, setSearchRaw] = useState('');
  const [filters, setFiltersRaw] = useState<F>(initialFilters);
  const debouncedSearch = useDebouncedValue(search, 350);

  const setSearch = useCallback((value: string) => {
    setSearchRaw(value);
    setPage(1);
  }, []);

  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFiltersRaw((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  return {
    page,
    setPage,
    search,
    setSearch,
    filters,
    setFilter,
    params: { page, limit, search: debouncedSearch || undefined, ...filters },
  };
}
