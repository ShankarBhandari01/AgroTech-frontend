'use client';

import { Activity, Info, Zap, Loader2, Lock } from 'lucide-react';
import { useFarmerRiskAssessment } from '@/lib/hooks/useFarmerRiskAssessment';
import { useRBAC } from '@/lib/core/useRBAC';

const STEP_LABELS = [
  'Enqueuing job to the queue broker',
  'Fetching satellite & weather telemetry',
  'Applying ML classifiers (XGBoost / RandomForest)',
  'Emitting prediction results',
];

/**
 * Reusable ML risk-assessment panel: a "Run Model Assessment" trigger, a live 4-step pipeline, and
 * the prediction result (risk level, score gauge, NDVI/NDWI + microclimate). All ML state lives in
 * the shared `useFarmerRiskAssessment` engine, so this renders the same way wherever it's dropped in
 * (unified user profile, farmer modal, …). Fully token-based → dark-aware.
 */
export function FarmerRiskAssessment({
  farmerId,
  currentRiskScore,
}: {
  farmerId?: string;
  currentRiskScore?: number | null;
}) {
  const rx = useFarmerRiskAssessment(farmerId);
  const { hasPermission } = useRBAC();
  // Running the model is gated (mirrors the backend ML_RUN): a dedicated ml:run permission when it
  // exists, else farmers:manage today. Extension workers can view the score but not trigger a run.
  const canRun = hasPermission('ml', 'run') || hasPermission('farmers', 'manage');
  const r = rx.result;
  const isHigh = r?.inference?.risk_level === 'CRITICAL' || r?.priority_label?.includes('High');
  const isMed = r?.inference?.risk_level === 'ELEVATED' || r?.priority_label?.includes('Medium');

  return (
    <div className="space-y-4">
      {/* Header: current score + run trigger */}
      <div className="flex items-center justify-between gap-4 bg-surface border border-line rounded-2xl p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold text-muted uppercase tracking-wider">Current Vulnerability</p>
          <p className="text-3xl font-bold text-content tabular-nums mt-0.5">
            {currentRiskScore != null ? Math.round(currentRiskScore) : '—'}
          </p>
        </div>
        {canRun ? (
          <button
            onClick={rx.run}
            disabled={!farmerId || !rx.isMLAvailable || rx.isRunning}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-fg shadow-sm hover:bg-primary-strong disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-95"
          >
            {rx.isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {rx.isRunning ? 'Assessing…' : 'Run Model Assessment'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <Lock className="w-3.5 h-3.5" /> Assessment run by administrators
          </span>
        )}
      </div>

      {!rx.isMLAvailable && (
        <div className="flex gap-2 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>ML service unavailable{rx.mlUnavailableReason ? ` — ${rx.mlUnavailableReason}` : ''}. Try again shortly.</span>
        </div>
      )}

      {/* Live pipeline + result */}
      {rx.status !== 'idle' && (
        <div className="bg-surface border border-line rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-content uppercase tracking-wider flex items-center gap-2">
            <Activity className="text-primary animate-pulse" size={16} /> Assessment Pipeline
          </h3>

          <div className="space-y-3.5">
            {STEP_LABELS.map((label, i) => {
              const done = rx.step > i || (i === 3 && rx.step === 3);
              const reached = rx.step >= i;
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
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-muted text-xs block uppercase tracking-wider">Assessment Status</span>
                  <span className={`inline-block px-3 py-1 mt-1 rounded-full text-xs font-bold border ${isHigh ? 'bg-critical-soft text-critical border-critical/25' : isMed ? 'bg-warning-soft text-warning border-warning/25' : 'bg-success-soft text-success border-success/25'}`}>
                    {r.inference?.risk_level || r.priority_label || 'NORMAL'}
                  </span>
                  {r.inference?.disease_type && (
                    <h4 className="text-xs font-bold text-content mt-1.5">{r.inference.disease_type}</h4>
                  )}
                </div>

                {/* Circular risk gauge */}
                <div className="flex flex-col items-center">
                  <span className="text-muted text-[10px] uppercase block tracking-wider mb-1">Risk Score</span>
                  <div className="relative flex items-center justify-center">
                    <svg className="w-16 h-16 -rotate-90">
                      <circle cx="32" cy="32" r="26" className="stroke-line" strokeWidth="4" fill="transparent" />
                      <circle
                        cx="32" cy="32" r="26"
                        stroke={isHigh ? '#ef4444' : '#10b981'}
                        strokeWidth="4" fill="transparent"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={2 * Math.PI * 26 * (1 - (r.risk_score_percent || 0) / 100)}
                      />
                    </svg>
                    <span className="absolute text-xs font-bold text-content">{r.risk_score_percent || 0}%</span>
                  </div>
                </div>
              </div>

              {r.spatiotemporal_indices && (
                <div className="grid grid-cols-2 gap-2 text-xs bg-subtle p-3 rounded-xl border border-line">
                  <div>
                    <span className="text-muted block">NDVI (Greenness):</span>
                    <span className="font-mono font-bold text-content">{r.spatiotemporal_indices.ndvi}</span>
                  </div>
                  <div>
                    <span className="text-muted block">NDWI (Water Stress):</span>
                    <span className="font-mono font-bold text-content">{r.spatiotemporal_indices.ndwi}</span>
                  </div>
                  {r.microclimate_metrics && (
                    <>
                      <div>
                        <span className="text-muted block">RH &ge; 85% Hours:</span>
                        <span className="font-mono font-bold text-content">{r.microclimate_metrics.rh_85_consecutive_hrs} hrs</span>
                      </div>
                      <div>
                        <span className="text-muted block">Incubation Window:</span>
                        <span className="font-mono font-bold text-content">{r.microclimate_metrics.incubation_hours} hrs</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
