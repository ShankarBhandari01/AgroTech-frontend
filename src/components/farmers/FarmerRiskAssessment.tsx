'use client';

import { Activity, Info, Zap, Loader2, Lock, Satellite } from 'lucide-react';
import { useFarmerRiskAssessment } from '@/lib/hooks/useFarmerRiskAssessment';
import { useRBAC } from '@/lib/core/useRBAC';
import { FarmerPredictionHistory } from '@/components/farmers/FarmerPredictionHistory';
import {
  COPING_GAP_LABELS,
  HAZARD_LABELS,
  type HazardKey,
  type MlHazard,
  type MlPredictionResult,
} from '@/lib/types/ml';

const STEP_LABELS = [
  'Enqueuing job to the queue broker',
  'Loading satellite and weather features',
  'Scoring hazard, exposure and vulnerability',
  'Emitting prediction results',
];

const HAZARD_ORDER: HazardKey[] = ['disease', 'drought', 'heat', 'vegetation'];

/** Bar colour encodes magnitude, so the reader ranks by eye without reading every number. */
function hazardTone(value: number) {
  if (value >= 0.6) return 'bg-critical';
  if (value >= 0.3) return 'bg-warning';
  return 'bg-success';
}

function pct(value?: number | null) {
  return value == null ? '—' : `${Math.round(value * 100)}%`;
}

function money(value?: number | null) {
  return value == null ? '—' : `$${Math.round(value).toLocaleString()}`;
}

/**
 * Hazard decomposition. The ML service no longer returns a single opaque score — it returns which
 * hazard drives it, and by how much. That is the difference between "risk 79" and "bring fungicide",
 * so it gets the most prominent treatment on the panel.
 */
function HazardBreakdown({ hazard }: { hazard: MlHazard }) {
  const rows = HAZARD_ORDER.map((key) => ({ key, value: hazard[key] ?? 0 })).sort(
    (a, b) => b.value - a.value,
  );

  return (
    <div className="space-y-2.5">
      <span className="text-muted text-[10px] uppercase block tracking-wider">Hazard breakdown</span>
      {rows.map(({ key, value }) => {
        const isDominant = hazard.dominant === key;
        return (
          <div key={key} className="flex items-center gap-3">
            <span
              className={`w-28 shrink-0 text-xs ${isDominant ? 'font-bold text-content' : 'text-muted'}`}
            >
              {HAZARD_LABELS[key]}
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-subtle overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${hazardTone(value)}`}
                style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }}
              />
            </div>
            <span
              className={`w-10 text-right text-xs font-mono tabular-nums ${isDominant ? 'font-bold text-content' : 'text-muted'}`}
            >
              {pct(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div>
      <span className="text-muted block text-[11px]">{label}</span>
      <span className="font-mono font-bold text-content">{value}</span>
      {hint && <span className="text-faint block text-[10px] mt-0.5">{hint}</span>}
    </div>
  );
}

/**
 * The decomposed assessment. Split out of the panel shell so it can be rendered from a fixture and
 * reviewed on its own, without a queue, a socket or a live model behind it.
 */
export function AssessmentResult({ r }: { r: MlPredictionResult }) {
  const level = r.inference?.risk_level;
  const isHigh = level === 'CRITICAL' || r.priority_label?.includes('High');
  const isMed = level === 'ELEVATED' || r.priority_label?.includes('Medium');
  const indices = r.spatiotemporal_indices;
  const micro = r.microclimate_metrics;
  const assessment = r.risk_assessment;
  const gaps = assessment?.vulnerability?.gaps ?? [];

  return (
    <div className="border-t border-line pt-5 space-y-5">
      {/* Status + gauge */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="text-muted text-xs block uppercase tracking-wider">Assessment status</span>
          <span className={`inline-block px-3 py-1 mt-1 rounded-full text-xs font-bold border ${isHigh ? 'bg-critical-soft text-critical border-critical/25' : isMed ? 'bg-warning-soft text-warning border-warning/25' : 'bg-success-soft text-success border-success/25'}`}>
            {level || r.priority_label || 'NORMAL'}
          </span>
          {r.inference?.dominant_hazard && r.inference.dominant_hazard !== 'none' && (
            <h4 className="text-xs font-bold text-content mt-1.5">
              {HAZARD_LABELS[r.inference.dominant_hazard]}
              {r.crop_type ? ` · ${r.crop_type}` : ''}
              {r.phenology_stage ? ` at ${r.phenology_stage.toLowerCase()}` : ''}
            </h4>
          )}
        </div>

        {/* Circular risk gauge */}
        <div className="flex flex-col items-center shrink-0">
          <span className="text-muted text-[10px] uppercase block tracking-wider mb-1">Risk score</span>
          <div className="relative flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90">
              <circle cx="32" cy="32" r="26" className="stroke-line" strokeWidth="4" fill="transparent" />
              <circle
                cx="32" cy="32" r="26"
                stroke={isHigh ? '#ef4444' : isMed ? '#f59e0b' : '#10b981'}
                strokeWidth="4" fill="transparent"
                strokeDasharray={2 * Math.PI * 26}
                strokeDashoffset={2 * Math.PI * 26 * (1 - (r.risk_score_percent || 0) / 100)}
              />
            </svg>
            <span className="absolute text-xs font-bold text-content tabular-nums">{r.risk_score_percent ?? 0}%</span>
          </div>
        </div>
      </div>

      {/* What to do about it */}
      {r.recommended_action && (
        <div className={`rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${isHigh ? 'border-critical/25 bg-critical-soft text-critical' : 'border-line bg-subtle text-content'}`}>
          {r.recommended_action}
        </div>
      )}

      {assessment?.hazard && <HazardBreakdown hazard={assessment.hazard} />}

      {/* Exposure — the number a triage queue sorts by */}
      {(assessment?.expected_loss_usd != null || r.crop_health) && (
        <div className="grid grid-cols-2 gap-3 text-xs bg-subtle p-3.5 rounded-xl border border-line">
          {assessment?.expected_loss_usd != null && (
            <Stat
              label="Expected loss"
              value={money(assessment.expected_loss_usd)}
              hint={assessment.value_at_risk_usd != null ? `of ${money(assessment.value_at_risk_usd)} at risk` : undefined}
            />
          )}
          {r.crop_health?.score != null && (
            <Stat
              label="Crop Health Index"
              value={`${Math.round(r.crop_health.score)}/100`}
              hint={r.crop_health.status}
            />
          )}
        </div>
      )}

      {/* Canopy + microclimate */}
      {(indices || micro) && (
        <div className="grid grid-cols-2 gap-3 text-xs bg-subtle p-3.5 rounded-xl border border-line">
          {indices?.ndvi != null && <Stat label="NDVI (greenness)" value={indices.ndvi} />}
          {indices?.ndwi != null && <Stat label="NDMI (leaf water)" value={indices.ndwi} />}
          {micro?.water_satisfaction_30d != null && (
            <Stat label="Water satisfaction, 30d" value={pct(micro.water_satisfaction_30d)} />
          )}
          {micro?.longest_dry_spell_days != null && (
            <Stat label="Longest dry spell" value={`${micro.longest_dry_spell_days} d`} />
          )}
          {micro?.cumulative_dsv != null && (
            <Stat
              label="Blight severity"
              value={`${micro.cumulative_dsv}/18`}
              hint={micro.spray_threshold_reached ? 'Spray threshold reached' : 'Below spray threshold'}
            />
          )}
          {micro?.heat_stress_days != null && micro.heat_stress_days > 0 && (
            <Stat label="Heat stress days" value={micro.heat_stress_days} hint="above 35 °C at flowering" />
          )}
        </div>
      )}

      {/* Coping gaps — what a programme could actually change */}
      {gaps.length > 0 && (
        <div>
          <span className="text-muted text-[10px] uppercase block tracking-wider mb-2">Coping gaps</span>
          <div className="flex flex-wrap gap-1.5">
            {gaps.map((gap) => (
              <span key={gap} className="rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] text-muted">
                {COPING_GAP_LABELS[gap] ?? gap.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Provenance. An assessment with no satellite scene is physics-only, and a reader
          deciding whether to act on it should be able to see that. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-faint border-t border-line pt-3">
        <span className="inline-flex items-center gap-1">
          <Satellite className="w-3 h-3" />
          {indices?.source === 'sentinel-2'
            ? `Sentinel-2${indices.sensing_date ? ` · ${indices.sensing_date}` : ''}`
            : 'No cloud-free scene — physics only'}
        </span>
        {r.model_version && <span>Model {r.model_version}</span>}
        {r.feature_source && <span>Features {r.feature_source}</span>}
      </div>
    </div>
  );
}

/**
 * Reusable ML risk-assessment panel: a "Run assessment" trigger, a live 4-step pipeline, and the
 * decomposed result — hazard breakdown, crop health, expected loss and the recommended action. All
 * ML state lives in the shared `useFarmerRiskAssessment` engine, so this renders the same way
 * wherever it is dropped in. Fully token-based → dark-aware.
 */
export function FarmerRiskAssessment({
  farmerId,
  currentRiskScore,
}: {
  farmerId?: string;
  currentRiskScore?: number | null;
}) {
  const rx = useFarmerRiskAssessment(farmerId);
  const { hasPermission, hasRole } = useRBAC();
  // Running the model is gated (mirrors the backend ML_RUN): a dedicated ml:run permission when it
  // exists, else farmers:manage today. Extension workers can view the score but not trigger a run.
  const canRun = hasPermission('ml', 'run') || hasPermission('farmers', 'manage');
  // Past assessments are admin-only, mirroring the backend's Authz.ML_HISTORY_READ. Narrower than
  // `canRun` on purpose: a run of scores about one named person is a heavier disclosure than the
  // single current score above, so seeing the history is not implied by being able to trigger it.
  const canSeeHistory = hasRole(['ADMIN', 'SUPER_ADMIN', 'OWNER']);
  const r = rx.result;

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
            {rx.isRunning ? 'Assessing…' : 'Run assessment'}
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

          {r && <AssessmentResult r={r} />}
        </div>
      )}

      {/* Lives here rather than in the two callers (UserProfileModal and farmer-profile) so both
          entry points get it from one mount instead of two copies drifting apart. */}
      {canSeeHistory && <FarmerPredictionHistory farmerId={farmerId} enabled={canSeeHistory} />}
    </div>
  );
}
