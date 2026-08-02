'use client';

import { Activity, Info, Leaf, Loader2 } from 'lucide-react';
import { useCropHealthPrediction, CropHealthInput } from '@/lib/hooks/useCropHealthPrediction';

const STEP_LABELS = [
  'Enqueuing job to the queue broker',
  'Fetching Sentinel-2 & weather telemetry',
  'Applying crop-health model',
  'Emitting health prediction',
];

/**
 * Crop-health assessment panel — the SECOND consumer of the shared prediction pipeline, mirroring
 * FarmerRiskAssessment. Identical run/step/error scaffolding (from usePredictionPipeline via
 * useCropHealthPrediction); only the input (lat/lon/crop) and the result rendering differ. This is
 * the proof that a new ML scenario is ~a wrapper + a result view, not a new pipeline.
 */
export function CropHealthAssessment({ input }: { input?: CropHealthInput }) {
  const rx = useCropHealthPrediction(input);
  const r = rx.result;
  // Expected crop-health result fields (scaffold): { health_label, ndvi, yield_forecast_pct,
  // pest_pressure, disease_incidence }. Swap to the model's real shape when the backend is wired.
  const healthLabel: string = r?.health_label || r?.inference?.health_level || 'UNKNOWN';
  const isPoor = /poor|critical|stress/i.test(healthLabel);
  const isFair = /fair|moderate|elevated/i.test(healthLabel);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 bg-surface border border-line rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-strong"><Leaf className="w-[18px] h-[18px]" /></span>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Crop Health</p>
            <p className="text-sm font-bold text-content">{input?.crop || 'Select a field'}</p>
          </div>
        </div>
        <button
          onClick={rx.run}
          disabled={!input || !rx.isMLAvailable || rx.isRunning}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-fg shadow-sm hover:bg-primary-strong disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-95"
        >
          {rx.isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Leaf className="w-4 h-4" />}
          {rx.isRunning ? 'Analyzing…' : 'Analyze Crop Health'}
        </button>
      </div>

      {!rx.isMLAvailable && (
        <div className="flex gap-2 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>ML service unavailable{rx.mlUnavailableReason ? ` — ${rx.mlUnavailableReason}` : ''}. Try again shortly.</span>
        </div>
      )}

      {rx.status !== 'idle' && (
        <div className="bg-surface border border-line rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-content uppercase tracking-wider flex items-center gap-2">
            <Activity className="text-primary animate-pulse" size={16} /> Analysis Pipeline
          </h3>

          <div className="space-y-3.5">
            {STEP_LABELS.map((label, i) => {
              const reached = rx.step >= i;
              const done = rx.step > i || (i === 3 && rx.step === 3);
              return (
                <div key={i} className="flex items-center gap-3 text-xs">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center border font-bold ${reached ? 'bg-primary-soft text-primary-strong border-primary/25' : 'bg-subtle border-line text-faint'}`}>
                    {done ? '✓' : i + 1}
                  </span>
                  <span className={reached ? 'text-content font-semibold' : 'text-muted'}>{label}</span>
                </div>
              );
            })}
          </div>

          {rx.error && (
            <div className="p-3.5 bg-critical-soft border border-critical/25 text-critical text-xs rounded-xl flex gap-2">
              <Info className="flex-shrink-0 mt-0.5" size={16} />
              <span>{rx.error}</span>
            </div>
          )}

          {r && (
            <div className="border-t border-line pt-5 space-y-4">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${isPoor ? 'bg-critical-soft text-critical border-critical/25' : isFair ? 'bg-warning-soft text-warning border-warning/25' : 'bg-success-soft text-success border-success/25'}`}>
                {healthLabel}
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs bg-subtle p-3 rounded-xl border border-line">
                <div><span className="text-muted block">NDVI (Greenness):</span><span className="font-mono font-bold text-content">{r.ndvi ?? '—'}</span></div>
                <div><span className="text-muted block">Yield Forecast:</span><span className="font-mono font-bold text-content">{r.yield_forecast_pct != null ? `${r.yield_forecast_pct}%` : '—'}</span></div>
                <div><span className="text-muted block">Pest Pressure:</span><span className="font-mono font-bold text-content">{r.pest_pressure ?? '—'}</span></div>
                <div><span className="text-muted block">Disease Incidence:</span><span className="font-mono font-bold text-content">{r.disease_incidence ?? '—'}</span></div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
