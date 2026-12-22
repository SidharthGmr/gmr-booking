'use client';

/**
 * The theme options the settings menu offers.
 *
 * Theme is one stored value, not a (mode, palette) pair: picking a colour palette implies
 * light mode, and picking Dark or System steps off the palette. Both lists are typed against
 * the same `Theme` union the provider accepts, so a value here can never be one the provider
 * would drop on the floor.
 */
export const THEME_MODES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const satisfies readonly { value: 'light' | 'dark' | 'system'; label: string }[];

/** `swatches` are plain hex values so the dots render without a Tailwind safelist. */
export const THEME_COLORS = [
  { value: 'light', label: 'Default', swatches: ['#01353c', '#93e85f'] },
  { value: 'red', label: 'Red', swatches: ['#dc2626', '#f87171'] },
  { value: 'green', label: 'Green', swatches: ['#16a34a', '#4ade80'] },
  { value: 'sunset', label: 'Sunset', swatches: ['#ea580c', '#fbbf24'] },
  { value: 'royal', label: 'Royal', swatches: ['#4f46e5', '#a78bfa'] },
] as const satisfies readonly { value: string; label: string; swatches: readonly string[] }[];
