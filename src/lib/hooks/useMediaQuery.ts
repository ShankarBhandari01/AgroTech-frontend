'use client';

import { useEffect, useState } from 'react';

/**
 * Reactively tracks a CSS media query. SSR-safe: returns `false` on the server and the first client
 * render (avoids a hydration mismatch), then updates on mount and on any subsequent match change.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [query]);

  return matches;
}
