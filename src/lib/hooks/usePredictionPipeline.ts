'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { socketService, getAuthRepository } from '@/lib/services';

export type PredictionStatus = 'idle' | 'initializing' | 'active' | 'processing' | 'completed' | 'failed';

/**
 * Scenario-specific job trigger: enqueue the prediction (any ML endpoint) and resolve to its jobId.
 * This is the ONE thing each scenario supplies — everything after (queue → socket room → progress →
 * result) is identical, so it lives in the pipeline below.
 */
export type PredictionTrigger = () => Promise<string | undefined | null>;

export interface PredictionPipeline<TResult = any> {
  run: () => Promise<void>;
  reset: () => void;
  status: PredictionStatus;
  /** 0..(stepCount-1) as the job moves queued → active → processing → completed. */
  step: number;
  result: TResult | null;
  error: string | null;
  jobId: string | null;
  isRunning: boolean;
  isMLAvailable: boolean;
  mlUnavailableReason: string | null;
}

/**
 * The reusable ML prediction ENGINE. Every scenario — farmer vulnerability, crop-health, pest/disease
 * detection — enqueues a job on the same BullMQ→FastAPI pipeline and receives the same realtime
 * `predictionStatus` events over the socket. This hook owns that shared machinery (run trigger, room
 * join, active/processing/completed/failed progression, 45s safety timeout, ML-availability listener,
 * cleanup); a scenario only provides its `trigger` (which endpoint to call) and renders its own result.
 *
 *   const pipe = usePredictionPipeline<FarmerRisk>({ trigger: () => runFarmerPredict(id) })
 *   const pipe = usePredictionPipeline<CropHealth>({ trigger: () => runCropHealth(fieldId) })
 */
export function usePredictionPipeline<TResult = any>(config: {
  trigger: PredictionTrigger;
  timeoutMs?: number;
}): PredictionPipeline<TResult> {
  const { trigger, timeoutMs = 45000 } = config;
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<PredictionStatus>('idle');
  const [step, setStep] = useState<number>(-1);
  const [result, setResult] = useState<TResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isMLAvailable, setIsMLAvailable] = useState(true);
  const [mlUnavailableReason, setMlUnavailableReason] = useState<string | null>(null);
  const timeoutRef = useRef<any>(null);

  useEffect(() => {
    const token = getAuthRepository().getToken();
    socketService.connect(token || undefined);
    const handleMLStatus = (data: { available: boolean; reason: string }) => {
      setIsMLAvailable(data.available);
      setMlUnavailableReason(data.reason);
    };
    socketService.on('mlServiceStatus', handleMLStatus);
    return () => {
      socketService.off('mlServiceStatus', handleMLStatus);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const isRunning = status === 'initializing' || status === 'active' || status === 'processing';

  const reset = useCallback(() => {
    setStatus('idle');
    setStep(-1);
    setResult(null);
    setError(null);
    setJobId(null);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  const run = useCallback(async () => {
    setError(null);
    setResult(null);
    setStatus('initializing');
    setStep(0); // Queued

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    // Client-side safety timeout so the UI never hangs if the ML service goes silent.
    timeoutRef.current = setTimeout(() => {
      setStatus('failed');
      setError('Prediction timed out. The ML service may be temporarily unavailable or overloaded. Please try again.');
    }, timeoutMs);

    try {
      const token = getAuthRepository().getToken();
      socketService.connect(token || undefined);

      const jid = await trigger();
      if (!jid) throw new Error('No prediction jobId returned from server.');
      setJobId(jid);

      socketService.emit('joinPredictionRoom', { jobId: jid });

      const handlePredictionStatus = (data: any) => {
        if (data.jobId !== jid) return;
        if (data.status === 'active') {
          setStatus('active');
          setStep(1);
        } else if (data.status === 'processing') {
          setStatus('processing');
          setStep(2);
        } else if (data.status === 'completed') {
          setStatus('completed');
          setStep(3);
          setResult((data.result?.prediction || data.result) as TResult);
          socketService.off('predictionStatus', handlePredictionStatus);
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        } else if (data.status === 'failed') {
          setStatus('failed');
          setError(data.error);
          socketService.off('predictionStatus', handlePredictionStatus);
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }
      };
      socketService.on('predictionStatus', handlePredictionStatus);
    } catch (err: any) {
      setStatus('failed');
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      const is503 = err.status === 503 || err.response?.status === 503 || err.message?.includes('503');
      const isCircuitBreaker = err.message?.includes('Circuit Breaker') || err.response?.data?.message?.includes('Circuit Breaker');
      setError(
        is503 || isCircuitBreaker
          ? 'The ML service is temporarily overloaded (Circuit Breaker active). Please wait 30 seconds for the service to recover and try again.'
          : (err.response?.data?.message || err.message || 'Failed to initialize the prediction job.'),
      );
    }
  }, [trigger, timeoutMs]);

  return { run, reset, status, step, result, error, jobId, isRunning, isMLAvailable, mlUnavailableReason };
}
