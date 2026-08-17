'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { socketService } from '@/lib/services';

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
    socketService.connect();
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
      socketService.connect();

      const jid = await trigger();
      if (!jid) throw new Error('No prediction jobId returned from server.');
      setJobId(jid);

      socketService.emit('joinPredictionRoom', { jobId: jid });

      const handlePredictionStatus = (data: any) => {
        if (data.jobId !== jid) return;
        // The backend emits UPPERCASE status strings — PredictionRunning/Completed/Failed render
        // "RUNNING"/"COMPLETED"/"FAILED" straight onto the socket. The strict lowercase equality
        // this replaces therefore matched NOTHING: every message arrived, every branch was skipped,
        // and the job sat in 'initializing' until the timeout below reported the ML service as
        // unavailable. Normalise once, then compare.
        const s = String(data.status ?? '').toLowerCase();
        if (s === 'active') {
          setStatus('active');
          setStep(1);
        // "RUNNING" is the only in-flight status the backend has; 'processing' is kept for any
        // producer still using the older name.
        } else if (s === 'running' || s === 'processing') {
          setStatus('processing');
          setStep(2);
        } else if (s === 'completed' || s === 'success') {
          setStatus('completed');
          setStep(3);
          // `result.prediction` is an Int class label (0/1/2) in the current ML schema, NOT a
          // nested payload. `result.prediction || result` therefore selected the NUMBER on every
          // real assessment (prediction is 1 whenever the model predicts a non-zero class), so the
          // card read risk_score_percent/inference/crop_health off an integer and rendered nothing.
          // Unwrap only when it really is a nested object, which keeps the older shape working.
          const r = data.result;
          const payload = r && typeof r.prediction === 'object' && r.prediction !== null ? r.prediction : r;
          setResult(payload as TResult);
          socketService.off('predictionStatus', handlePredictionStatus);
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        } else if (s === 'failed') {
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
