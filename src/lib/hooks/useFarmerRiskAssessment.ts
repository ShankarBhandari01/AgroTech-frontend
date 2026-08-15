'use client';

import { useCallback } from 'react';
import { useRunPredictionMutation } from '@/lib/queries/farmers/farmers';
import { usePredictionPipeline } from '@/lib/hooks/usePredictionPipeline';
import type { MlPredictionResult } from '@/lib/types/ml';

/**
 * Farmer vulnerability scenario — a THIN wrapper over the shared {@link usePredictionPipeline} engine.
 * It supplies only the farmer-specific trigger (which endpoint to enqueue); the queue→socket→
 * progress→result machinery is entirely the generic pipeline's. Copy this shape for the next
 * scenario (crop-health, pest/disease): swap the mutation, keep the pipeline.
 *
 * The pipeline is parameterised with {@link MlPredictionResult} rather than left as `any`, so a
 * field renamed on the ML side fails the build instead of silently rendering an em-dash.
 *
 * The model name/alias state that used to live here is gone: the ML service has one model now and
 * ignores both, and nothing in the UI ever exposed a selector for them.
 */
export function useFarmerRiskAssessment(farmerId?: string) {
  const runPredictionMutation = useRunPredictionMutation();

  const trigger = useCallback(async () => {
    if (!farmerId) return null;
    const res = await runPredictionMutation.mutateAsync({ farmerId });
    return res?.jobId ?? null;
  }, [farmerId, runPredictionMutation]);

  return usePredictionPipeline<MlPredictionResult>({ trigger });
}
