'use client';

import { useCallback, useRef, useState } from 'react';
import { GeocodeResult, verifyAddress } from '@/lib/services/geocoding.service';

export type VerifyStatus = 'idle' | 'loading' | 'verified' | 'not_found' | 'error';

interface VerifyState {
  status: VerifyStatus;
  result?: GeocodeResult;
  error?: string;
}

/**
 * Wraps the Nominatim `verifyAddress` call in component-friendly state (idle/loading/verified/…),
 * cancelling any in-flight request when a newer one starts. UI-agnostic: the caller decides how to
 * render each status and what to do with a verified result (fill coords, cross-check the LGA, …).
 */
export function useAddressVerification() {
  const [state, setState] = useState<VerifyState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  const verify = useCallback(async (query: string, opts?: { state?: string }): Promise<GeocodeResult | null> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({ status: 'loading' });
    try {
      const result = await verifyAddress(query, { state: opts?.state, signal: controller.signal });
      if (controller.signal.aborted) return null;
      if (!result) {
        setState({ status: 'not_found' });
        return null;
      }
      setState({ status: 'verified', result });
      return result;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      setState({ status: 'error', error: err instanceof Error ? err.message : 'Verification failed' });
      return null;
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { ...state, verify, reset };
}
