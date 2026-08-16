'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * False during server rendering and the hydration pass, true afterwards — for components that
 * cannot render until the DOM exists (Leaflet, portals).
 *
 * This replaces the `useState(false)` + `useEffect(() => setMounted(true))` idiom, which costs an
 * extra render pass on every mount and trips react-hooks/set-state-in-effect. Same semantics,
 * no state.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
