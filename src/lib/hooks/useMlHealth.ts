'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getDashboardApiService } from '@/lib/services';

/**
 * Readiness of the satellite/ML inference backend (GET /ml/health), used to disable the "analyze"
 * action before the user clicks rather than letting them submit a doomed job.
 *
 * Event-driven, NOT polling: it checks once on mount (for the initial disabled state) and exposes
 * `refresh()` for on-demand re-verification — call it when the user opens the feature or clicks a
 * "recheck" affordance. No background interval, so it costs nothing while the feature sits idle.
 * `available === null` means the first check is still in flight.
 */
export function useMlHealth() {
  const [available, setAvailable] = useState<boolean | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const ok = await getDashboardApiService().getMlServiceHealth();
      setAvailable(ok);
      return ok;
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDashboardApiService()
      .getMlServiceHealth()
      .then((ok) => {
        if (active) setAvailable(ok);
      });
    return () => {
      active = false;
    };
  }, []);

  return { available, checking: available === null, refresh };
}
