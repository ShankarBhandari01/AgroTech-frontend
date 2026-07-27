'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePredictColdstartMutation } from '@/lib/queries/dashboard/dashboard';
import { socketService, getAuthRepository } from '@/lib/services';

export type PredictionJobStatus = 'idle' | 'initializing' | 'processing' | 'completed' | 'failed';

export interface PredictionJobParams {
  latitude: number;
  longitude: number;
  state?: string;
  cropType?: string;
  farmSize?: number;
}

/**
 * Shared coldstart-prediction runner: fires POST /ml/coldstart/predict, then streams the job's
 * result over the notifications WebSocket. Extracted from the crop-health "Custom Field Analyzer"
 * so the globe's click-to-analyze and the analyzer tab use one implementation.
 *
 * Matches the backend's lowercase status values (PredictionStatus.dbValue) case-insensitively, and
 * cleans up its socket listeners on completion / new run / unmount.
 */
export function usePredictionJob() {
  const [status, setStatus] = useState<PredictionJobStatus>('idle');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = usePredictColdstartMutation();
  const cleanupRef = useRef<(() => void) | null>(null);

  // Drop listeners if the consumer unmounts mid-job.
  useEffect(() => () => cleanupRef.current?.(), []);

  const run = useCallback(
    async (params: PredictionJobParams) => {
      cleanupRef.current?.(); // detach any previous job's listeners
      cleanupRef.current = null;
      setStatus('initializing');
      setError(null);
      setResult(null);

      const token = getAuthRepository().getToken();
      socketService.connect(token || undefined, '/notifications');

      try {
        const res: any = await mutation.mutateAsync({ farmSize: 2.5, ...params });
        const jobId = String(res?.data?.jobId ?? res?.jobId ?? '');
        if (!jobId) throw new Error('Prediction job failed to initialize.');
        setStatus('processing');

        const handle = (data: any) => {
          const evJob = String(data?.jobId ?? '');
          if (evJob && evJob !== jobId) return; // a different job's event
          const s = String(data?.status ?? '').toLowerCase();
          if (s === 'completed' || s === 'success') {
            setResult(data?.result ?? data?.payload ?? null);
            setStatus('completed');
            cleanupRef.current?.();
          } else if (s === 'failed') {
            setError(data?.error ?? 'Satellite inference failed.');
            setStatus('failed');
            cleanupRef.current?.();
          }
        };
        const cleanup = () => {
          socketService.off('predictionStatus', handle);
          socketService.off('predictionCompleted', handle);
          cleanupRef.current = null;
        };
        cleanupRef.current = cleanup;
        socketService.on('predictionStatus', handle);
        socketService.on('predictionCompleted', handle);
      } catch (e: any) {
        setStatus('failed');
        setError(e?.message ?? 'Inference request error.');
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
