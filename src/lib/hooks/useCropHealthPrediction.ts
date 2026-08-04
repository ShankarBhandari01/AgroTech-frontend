'use client';

import { useCallback } from 'react';
import { useRunCropHealthPredictionMutation } from '@/lib/queries/dashboard/dashboard';
import { usePredictionPipeline } from '@/lib/hooks/usePredictionPipeline';

export interface CropHealthInput {
  latitude: number;
  longitude: number;
  crop: string;
  state?: string;
}

/**
 * Crop-health scenario — the SECOND consumer of {@link usePredictionPipeline}, proving the engine is
 * scenario-agnostic. It differs from the farmer scenario in exactly two ways: (1) the trigger calls a
 * different endpoint with different params, (2) the caller renders a crop-health result. Everything
 * else — queue → socket room → active/processing/completed/failed → result, timeout, ML availability —
 * is the shared pipeline, unchanged. Pest/disease detection would be a third wrapper just like this.
 */
export function useCropHealthPrediction(input?: CropHealthInput) {
  const mutation = useRunCropHealthPredictionMutation();

  const trigger = useCallback(async () => {
    if (!input) return null;
    const res = await mutation.mutateAsync(input);
    return res?.jobId ?? null;
  }, [input?.latitude, input?.longitude, input?.crop, input?.state, mutation]);

  return usePredictionPipeline({ trigger });
}
