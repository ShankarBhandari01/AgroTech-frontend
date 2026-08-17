'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, History, Loader2 } from 'lucide-react';
import { usePredictionHistoryQuery } from '@/lib/queries/farmers/farmers';

const PAGE_SIZE = 10;

/**
 * Only the task types a farmer's own history can contain. COLDSTART_COORDINATES and CROP_HEALTH are
 * coordinate-scoped — they are enqueued with `farmerId = null`, so they can never appear on this
 * list and offering them as filters would be offering a guaranteed empty result.
 */
const TASK_TYPE_LABELS: Record<string, string> = {
  FARMER_RISK: 'Risk assessment',
  FARMER_CROP_VULNERABILITY: 'Crop vulnerability',
  CROP_HEALTH_VULNERABILITY: 'Crop health vulnerability',
};

/** Must match RiskBand on the backend — HIGH starts at the same 70 that raises an alert. */
const RISK_BANDS = [
  { value: '', label: 'All risk' },
  { value: 'LOW', label: 'Low (<40)' },
  { value: 'MEDIUM', label: 'Medium (40–70)' },
  { value: 'HIGH', label: 'High (70+)' },
];

function bandTone(score: number | null | undefined) {
  if (score == null) return 'bg-subtle text-muted border-line';
  if (score >= 70) return 'bg-critical-soft text-critical border-critical/25';
  if (score >= 40) return 'bg-warning-soft text-warning border-warning/25';
  return 'bg-success-soft text-success border-success/25';
}

function formatWhen(value?: string) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' · ' +
        d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/**
 * Past risk assessments for one farmer — admin-only, mirroring the server's Authz.ML_HISTORY_READ.
 * The caller decides whether to render this at all; the query is additionally gated on `enabled` so
 * a non-admin never fires a request that can only 403.
 *
 * Filtering and paging are the SERVER's, not this component's: a farmer with a long history would
 * otherwise ship every row to the browser just to hide most of them, and the risk bands have to
 * agree with the thresholds the backend alerts on.
 */
export function FarmerPredictionHistory({
  farmerId,
  enabled = true,
}: {
  farmerId?: string;
  enabled?: boolean;
}) {
  const [page, setPage] = useState(0);
  const [riskBand, setRiskBand] = useState('');
  const [taskType, setTaskType] = useState('');

  const { data, isLoading, isError } = usePredictionHistoryQuery(
    farmerId,
    { page, riskBand: riskBand || undefined, taskType: taskType || undefined, limit: PAGE_SIZE },
    enabled,
  );

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);

  // Any filter change resets to the first page — page 3 of the old filter is meaningless under
  // the new one, and landing on an empty page reads as "no history" rather than "no matches".
  const applyFilter = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setPage(0);
  };

  const selectClass =
    'rounded-lg border border-line bg-subtle text-content text-xs px-2.5 py-1.5 outline-none focus:border-content/30';

  return (
    <div className="border-t border-line pt-5 space-y-3.5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="text-muted text-xs uppercase tracking-wider flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          Assessment history
          {total > 0 && <span className="tabular-nums">({total})</span>}
        </span>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by risk band"
            className={selectClass}
            value={riskBand}
            onChange={(e) => applyFilter(setRiskBand)(e.target.value)}
          >
            {RISK_BANDS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by assessment type"
            className={selectClass}
            value={taskType}
            onChange={(e) => applyFilter(setTaskType)(e.target.value)}
          >
            <option value="">All types</option>
            {Object.entries(TASK_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-muted text-xs py-6 justify-center">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Loading history…
        </div>
      ) : isError ? (
        <p className="text-muted text-xs py-6 text-center">
          Could not load this farmer&apos;s history.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-muted text-xs py-6 text-center">
          {riskBand || taskType
            ? 'No assessments match these filters.'
            : 'No assessments have been run for this farmer yet.'}
        </p>
      ) : (
        <>
          {/* Wide content scrolls inside its own box rather than the page. */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted text-[10px] uppercase tracking-wider text-left">
                  <th className="font-medium pb-2 pr-3">When</th>
                  <th className="font-medium pb-2 pr-3">Type</th>
                  <th className="font-medium pb-2 pr-3">Status</th>
                  <th className="font-medium pb-2 text-right">Risk</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row: any) => {
                  const score = row?.result?.risk_score_percent ?? null;
                  return (
                    <tr key={row.id} className="border-t border-line">
                      <td className="py-2.5 pr-3 text-content whitespace-nowrap">
                        {formatWhen(row.createdAt)}
                      </td>
                      <td className="py-2.5 pr-3 text-muted whitespace-nowrap">
                        {TASK_TYPE_LABELS[row.taskType] ?? row.taskType}
                      </td>
                      <td className="py-2.5 pr-3 text-muted capitalize">{row.status}</td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border font-bold tabular-nums ${bandTone(score)}`}
                        >
                          {/* A degraded run carries no score. Showing 0% would be a reading the
                              model never made. */}
                          {score == null ? 'n/a' : `${Math.round(score)}%`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {lastPage > 0 && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-muted text-[10px] tabular-nums">
                Page {page + 1} of {lastPage + 1}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-line p-1.5 text-content disabled:opacity-40 disabled:cursor-not-allowed hover:bg-subtle transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  className="rounded-lg border border-line p-1.5 text-content disabled:opacity-40 disabled:cursor-not-allowed hover:bg-subtle transition"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
