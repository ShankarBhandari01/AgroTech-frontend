'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePredictColdstartMutation } from '@/lib/queries/dashboard/dashboard';
import { socketService } from '@/lib/services';

export type PredictionJobStatus = 'idle' | 'initializing' | 'processing' | 'completed' | 'failed';

export interface PredictionJobParams {
  latitude: number;
  longitude: number;
  state?: string;
  cropType?: string;
  farmSize?: number;
}

// If no terminal WebSocket event (completed/failed) arrives within this window we assume the ML
// service is unreachable and surface a friendly "try again". This is a last-resort guard, NOT
// polling — the result is delivered purely by the WebSocket callback; this only prevents an
// infinite spinner when the service is fully down and never emits anything.
const RESULT_TIMEOUT_MS = 45_000;

const SERVICE_DOWN_MESSAGE =
  'The satellite analysis service is unavailable right now. Please try again in a little while.';

// Every failure surfaces the SAME generic, non-technical message. We deliberately never render the
// raw backend/socket error (it can leak internal endpoints, hosts, stack detail) — the user only
// needs to know the service isn't available and to retry.

/**
 * Shared coldstart-prediction runner: fires POST /ml/coldstart/predict, then streams the job's
 * result over the notifications WebSocket. Extracted from the crop-health "Custom Field Analyzer"
 * so the globe's click-to-analyze and the analyzer tab use one implementation.
 *
 * Race-safe: the status listener is attached (and buffers events) BEFORE the enqueue request is
 * fired, then replayed once the jobId is known — the backend's status sink doesn't replay, so a
 * completed/failed emitted between enqueue and listener-attach (which happens when the ML service
 * fails fast, e.g. it's down) would otherwise be lost and leave the UI spinning forever.
 */
export function usePredictionJob() {
  const [status, setStatus] = useState<PredictionJobStatus>('idle');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = usePredictColdstartMutation();
  const cleanupRef = useRef<(() => void) | null>(null);

  // Drop listeners / timers if the consumer unmounts mid-job.
  useEffect(() => () => cleanupRef.current?.(), []);

  const run = useCallback(
    async (params: PredictionJobParams) => {
      cleanupRef.current?.(); // detach any previous job's listeners/timer
      cleanupRef.current = null;
      setStatus('initializing');
      setError(null);
      setResult(null);

      // No argument: the socket lives at the service's default "/ws/notifications". Passing the
      // bare "/notifications" resolved to the REST inbox route once the backend strips /api/v1,
      // so the upgrade failed and the shared socket singleton burned its reconnect budget.
      socketService.connect();

      let jobId: string | null = null;
      let settled = false;
      const buffer: any[] = [];
      let timeoutId: ReturnType<typeof setTimeout> | null = null;

      const finish = () => {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = null;
        socketService.off('predictionStatus', handle);
        cleanupRef.current = null;
      };

      // Act on one status message for our job. 'queued'/'running' keep us in 'processing'.
      const apply = (data: any) => {
        if (settled) return;
        const s = String(data?.status ?? '').toLowerCase();
        if (s === 'completed' || s === 'success') {
          settled = true;
          setResult(data?.result ?? data?.payload ?? null);
          setStatus('completed');
          finish();
        } else if (s === 'failed') {
          settled = true;
          setError(SERVICE_DOWN_MESSAGE); // never surface data?.error (may leak backend detail)
          setStatus('failed');
          finish();
        }
      };

      const handle = (data: any) => {
        if (!jobId) {
          buffer.push(data); // jobId not known yet — buffer and replay once it is
          return;
        }
        const evJob = String(data?.jobId ?? '');
        if (evJob && evJob !== jobId) return; // a different job's event
        apply(data);
      };

      cleanupRef.current = finish;
      // 'predictionStatus' fires for EVERY server message (see socket.service.ts dispatch), so this
      // single listener covers queued/running/completed/failed.
      socketService.on('predictionStatus', handle);

      try {
        const res: any = await mutation.mutateAsync({ farmSize: 2.5, ...params });
        jobId = String(res?.data?.jobId ?? res?.jobId ?? '');
        if (!jobId) throw new Error('Prediction job failed to initialize.');
        setStatus('processing');

        // Replay anything that arrived before we knew our jobId.
        const pending = buffer.splice(0);
        for (const d of pending) {
          const evJob = String(d?.jobId ?? '');
          if (!evJob || evJob === jobId) apply(d);
          if (settled) break;
        }

        if (!settled) {
          timeoutId = setTimeout(() => {
            if (settled) return;
            settled = true;
            setStatus('failed');
            setError(SERVICE_DOWN_MESSAGE);
            finish();
          }, RESULT_TIMEOUT_MS);
        }
      } catch {
        finish();
        setStatus('failed');
        setError(SERVICE_DOWN_MESSAGE);
      }
    },
    [mutation]
  );

  const reset = useCallback(() => {
    cleanupRef.current?.();
    setStatus('idle');
    setResult(null);
    setError(null);
  }, []);

  return { status, result, error, run, reset };
}
