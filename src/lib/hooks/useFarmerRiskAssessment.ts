'use client';

import { useCallback, useState } from 'react';
import { useRunPredictionMutation } from '@/lib/queries/farmers/farmers';
import { usePredictionPipeline } from '@/lib/hooks/usePredictionPipeline';

/**
 * Farmer vulnerability scenario — a THIN wrapper over the shared {@link usePredictionPipeline} engine.
 * It supplies only the farmer-specific trigger (which endpoint + params to enqueue) and the model
 * selection; the queue→socket→progress→result machinery is entirely the generic pipeline's. Copy this
 * shape for the next scenario (crop-health, pest/disease): swap the mutation + params, keep the pipeline.
 *
 * Result payload shape (`pipe.result`): { inference?, priority_label?, risk_score_percent?,
 * spatiotemporal_indices?, microclimate_metrics? } — see FarmerRiskAssessment for rendering.
 */
export function useFarmerRiskAssessment(
  farmerId?: string,
  opts?: { modelName?: string; modelAlias?: string },
) {
  const [modelName, setModelName] = useState(opts?.modelName ?? 'farmerXential_model');
  const [modelAlias, setModelAlias] = useState(opts?.modelAlias ?? 'prod');
  const runPredictionMutation = useRunPredictionMutation();

  const trigger = useCallback(async () => {
    if (!farmerId) return null;
    const res = await runPredictionMutation.mutateAsync({ farmerId, modelName, modelAlias });
    return res?.jobId ?? null;
  }, [farmerId, modelName, modelAlias, runPredictionMutation]);

  // Only `trigger` (memoized above) is read by the pipeline, so a fresh config object is harmless.
  const pipeline = usePredictionPipeline({ trigger });

  return { ...pipeline, modelName, setModelName, modelAlias, setModelAlias };
}
