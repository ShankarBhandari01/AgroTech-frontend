'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Radio, History, ShieldAlert } from 'lucide-react';
import { useLiveFieldPositionsQuery, useWorkerTrailQuery, useUsersQuery } from '@/lib/queries/dashboard/dashboard';

// ssr:false is required, not stylistic — Leaflet touches `window` at module scope and would crash
// the server render.
const FieldLiveMap = dynamic(() => import('./FieldLiveMap'), {
  ssr: false,
  loading: () => <div className="h-[520px] w-full rounded-2xl bg-subtle animate-pulse" />,
});

function ageLabel(iso: string): string {
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

export function FieldMapTab() {
  const { data: positions = [], isLoading, isError } = useLiveFieldPositionsQuery();
  const [selected, setSelected] = useState<string | null>(null);

  // Loading a trail writes an audit row server-side naming who viewed whom, so it is fetched only
  // after an explicit click — never speculatively for everyone on the map.
  const { data: trail = [], isFetching: trailLoading } = useWorkerTrailQuery(selected);

  // Names for the ids the presence endpoint returns. Reuses the directory query rather than adding
  // another endpoint; falls back to a short id when the lookup has nothing.
  const { data: usersData } = useUsersQuery('all', 'EXTENSION_WORKER', 1, 100, '', undefined, undefined, undefined);
  const nameById = React.useMemo(() => {
    const map = new Map<string, string>();
    (usersData?.data ?? []).forEach((u: any) => map.set(u.id, `${u.firstName} ${u.lastName}`));
    return map;
  }, [usersData]);

  const points = positions.map((p: any) => ({ ...p, name: nameById.get(p.userId) }));
  const selectedName = selected ? nameById.get(selected) ?? selected.slice(0, 8) : null;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-content flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-500" /> Field Map
          </h2>
          <p className="text-xs text-muted mt-1">
            Workers currently on shift. Positions older than 5 minutes are dropped, and tracking
            only runs while a worker has an open shift.
          </p>
        </div>
        <span
          role="status"
          aria-live="polite"
          className="text-sm font-semibold tabular-nums text-content bg-subtle border border-line rounded-lg px-3 py-1.5"
        >
          {isLoading ? '—' : points.length} on shift
        </span>
      </div>

      {isError ? (
        <div className="p-8 text-center text-sm text-critical">Could not load field positions.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <FieldLiveMap
              points={points}
              trail={selected ? trail : undefined}
              selectedUserId={selected}
              onSelect={setSelected}
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-2">
              <Radio className="w-3.5 h-3.5" /> On shift
            </h3>

            {points.length === 0 && !isLoading ? (
              <div className="p-6 text-center rounded-2xl border border-line bg-surface">
                <p className="text-sm font-medium text-muted">Nobody is on shift.</p>
                <p className="text-xs text-faint mt-1">
                  Positions appear once a worker starts a shift in the field app.
                </p>
              </div>
            ) : (
              points.map((p: any) => (
                <button
                  key={p.userId}
                  onClick={() => setSelected(p.userId === selected ? null : p.userId)}
                  aria-pressed={p.userId === selected}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    p.userId === selected
                      ? 'border-primary bg-subtle'
                      : 'border-line bg-surface hover:bg-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-content truncate">
                      {p.name ?? p.userId.slice(0, 8)}
                    </span>
                    <span className="text-[11px] text-muted shrink-0">{ageLabel(p.recordedAt)}</span>
                  </div>
                  <div className="text-[11px] text-muted mt-1 flex gap-3">
                    {p.accuracyM ? <span>±{Math.round(p.accuracyM)}m</span> : null}
                    {p.batteryPct != null ? <span>{p.batteryPct}% battery</span> : null}
                  </div>
                </button>
              ))
            )}

            {selected && (
              <div className="p-3 rounded-xl border border-line bg-surface">
                <p className="text-xs font-semibold text-content flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" /> Trail — {selectedName}
                </p>
                <p className="text-[11px] text-muted mt-1">
                  {trailLoading ? 'Loading…' : `${trail.length} fixes in the last 24 hours`}
                </p>
                {/* Stated plainly in the UI, not buried in a policy document: the person looking
                    should know the look is recorded. */}
                <p className="text-[11px] text-faint mt-2 flex items-start gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-px" />
                  Viewing a worker&apos;s history is recorded in the audit log.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
