'use client';

import { useEffect } from 'react';

/*
 * Smooth, hash-free anchors for the public site.
 *
 * Renders nothing: mounted once in the public layout, it catches clicks on same-page anchor
 * links (/#book, #how-it-works, ...) in the capture phase - before Next's Link handler runs -
 * scrolls to the target smoothly, and never lets the hash reach the address bar. Arriving
 * from another page with a hash still works: the effect scrolls to the section, then takes
 * the hash off the URL.
 *
 * scrollIntoView respects each section's scroll-margin (`scroll-mt-*`), so targets still
 * clear the sticky header, and the browser's reduced-motion setting turns the glide into a
 * jump on its own.
 */
export default function AnchorSmoothScroll() {
  useEffect(() => {
    const smooth = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? ('auto' as const) : ('smooth' as const);

    const onClick = (event: MouseEvent) => {
      // Modified clicks (new tab, download) keep their native meaning.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as HTMLElement).closest?.('a');
      if (!anchor || !anchor.getAttribute('href')?.includes('#')) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;

      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: smooth, block: 'start' });
    };

    // Capture phase: this must run before Next's Link onClick, which would set the hash.
    document.addEventListener('click', onClick, true);

    // A cross-page arrival (/blog -> /#book) lands with the hash; honour it, then clean it off.
    if (window.location.hash) {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (target) {
        window.setTimeout(() => {
          target.scrollIntoView({ behavior: smooth, block: 'start' });
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }, 60);
      }
    }

    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
