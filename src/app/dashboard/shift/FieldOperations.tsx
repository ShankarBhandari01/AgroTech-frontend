'use client';

import React, { useState } from 'react';
import { Clock, MapPin, AlertTriangle, Search, ChevronLeft, ChevronRight, Radio } from 'lucide-react';
import { useFieldShiftsQuery } from '@/lib/queries/dashboard/dashboard';
import { FieldMapTab } from '@/app/dashboard/users/components/FieldMapTab';

/**
 * Admin view of /dashboard/shift. Live map and shift history live together because they answer two
 * halves of one question — where the team is now, and what they did — and splitting them across
 * screens made you hold one in your head while looking at the other.
 */

function hhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function FieldOperations() {
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 7 * 86400000);

  const [from, setFrom] = useState(isoDate(weekAgo));
  const [to, setTo] = useState(isoDate(today));
  const [openOnly, setOpenOnly] = useState(false);
  const [minMinutes, setMinMinutes] = useState<string>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  // Page stored with the filter combination it belongs to, so changing a filter resets to page 1
  // without an effect — which used to fetch the old page number once before correcting itself.
  const [pageState, setPageState] = useState<{ key: string; page: number }>({ key: '', page: 1 });
  const limit = 20;

  // Debounced so a filter change is one request per pause, not one per keystroke — each call is a
  // grouped query with a LATERAL lookup per shift, not something to fire on every character.
  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const filterKey = [from, to, openOnly, minMinutes, debouncedSearch].join('|');
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (next: number | ((p: number) => number)) =>
    setPageState({ key: filterKey, page: typeof next === 'function' ? next(page) : next });

  const { data, isLoading, isError } = useFieldShiftsQuery({
    // Dates come from <input type="date"> as YYYY-MM-DD; widen to the full day so "to = today"
    // includes shifts that started this afternoon rather than cutting at midnight.
    from: from ? `${from}T00:00:00Z` : undefined,
    to: to ? `${to}T23:59:59Z` : undefined,
    openOnly,
    minMinutes: minMinutes ? Number(minMinutes) : undefined,
    search: debouncedSearch || undefined,
    page,
    limit,
  });

  const groups: any[] = data?.data ?? [];
  const total: number = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-8">
      <FieldMapTab />

      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-content flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" /> Shift History
            </h2>
            <p className="text-xs text-muted mt-1">
              Time on duty per worker. Totals cover the whole selected window, not just this page.
            </p>
          </div>
          <span className="text-sm font-semibold tabular-nums text-content bg-subtle border border-line rounded-lg px-3 py-1.5">
            {isLoading ? '—' : total} worker{total === 1 ? '' : 's'}
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3 mb-4 p-4 rounded-2xl border border-line bg-surface">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">From</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-2 rounded-lg bg-subtle border border-line text-sm text-content focus:border-primary focus:outline-none" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">To</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className="px-3 py-2 rounded-lg bg-subtle border border-line text-sm text-content focus:border-primary focus:outline-none" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Min time on duty</span>
            <select value={minMinutes} onChange={(e) => setMinMinutes(e.target.value)}
              className="px-3 py-2 rounded-lg bg-subtle border border-line text-sm text-content focus:border-primary focus:outline-none">
              <option value="">Any</option>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="240">4 hours</option>
              <option value="480">8 hours</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 flex-1 min-w-[180px]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Worker</span>
            <span className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-subtle border border-line text-sm text-content placeholder:text-faint focus:border-primary focus:outline-none" />
            </span>
          </label>
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-subtle border border-line cursor-pointer">
            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="accent-emerald-600" />
            <span className="text-sm text-content">On shift now</span>
          </label>
        </div>

        {isError ? (
          <div className="p-8 text-center text-sm text-critical">Could not load shifts.</div>
        ) : isLoading ? (
          <div className="p-8 text-center text-sm text-muted">Loading…</div>
        ) : groups.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-line bg-surface">
            <p className="text-sm font-medium text-muted">No shifts in this window.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <details key={g.userId} className="rounded-2xl border border-line bg-surface overflow-hidden group" open={g.onShiftNow}>
                <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 hover:bg-subtle transition-colors">
                  <span className="flex items-center gap-2 min-w-[180px]">
                    {g.onShiftNow && <Radio className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                    <span className="font-semibold text-content truncate">{g.name}</span>
                  </span>
                  <Stat label="Shifts" value={g.shiftCount} />
                  <Stat label="Time on duty" value={hhmm(g.totalMinutes)} />
                  <Stat label="Fixes" value={g.totalPoints} />
                  {/* Surfaced, not hidden: a shift the system closed on timeout is a dead battery,
                      not a completed day, and averaging it in silently would flatter the numbers. */}
                  {g.autoClosedCount > 0 && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                      <AlertTriangle className="w-3.5 h-3.5" /> {g.autoClosedCount} auto-closed
                    </span>
                  )}
                </summary>

                <div className="border-t border-line divide-y divide-line">
                  {g.shifts.map((s: any) => (
                    <div key={s.shiftId} className="px-4 py-2.5 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                      <span className="text-content font-medium min-w-[150px]">
                        {new Date(s.startedAt).toLocaleString()}
                      </span>
                      <span className="text-muted">
                        {s.open ? <span className="text-emerald-600 font-semibold">On shift</span> : `→ ${new Date(s.endedAt).toLocaleTimeString()}`}
                      </span>
                      <span className="tabular-nums text-content">{hhmm(s.durationMinutes)}</span>
                      <span className="text-muted tabular-nums">{s.pointCount} fixes</span>
                      {s.lastLatitude != null && s.lastLongitude != null ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${s.lastLatitude}&mlon=${s.lastLongitude}#map=15/${s.lastLatitude}/${s.lastLongitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary hover:underline tabular-nums"
                        >
                          <MapPin className="w-3 h-3" />
                          {s.lastLatitude.toFixed(4)}, {s.lastLongitude.toFixed(4)}
                        </a>
                      ) : (
                        <span className="text-faint">no location</span>
                      )}
                      {s.autoClosed && <span className="text-amber-600 font-semibold">auto-closed</span>}
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-xs text-muted">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
                className="px-3 py-1.5 rounded-lg border border-line bg-surface text-sm text-content disabled:opacity-40 flex items-center gap-1">
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-line bg-surface text-sm text-content disabled:opacity-40 flex items-center gap-1">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className="text-[10px] uppercase tracking-wider text-faint">{label}</span>
      <span className="text-sm font-semibold tabular-nums text-content">{value}</span>
    </span>
  );
}
