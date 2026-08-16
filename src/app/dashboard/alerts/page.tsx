'use client';

import { useMemo, useState } from 'react';
import AlertCard from '@/components/AlertCard';
import { useActiveAlerts } from '@/lib/queries/dashboard/dashboard';
import { AlertLevel } from '@/types';
import { Filter, SortAsc } from 'lucide-react';

const allLevels: AlertLevel[] = ['critical', 'high', 'medium', 'low'];

export default function AlertsPage() {
  const [filterLevel, setFilterLevel] = useState<AlertLevel | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'risk' | 'date' | 'farmers'>('risk');

  // Real alerts. This page was rendering the hardcoded demo array from lib/data, so it showed the
  // same six fake alerts to everyone regardless of what the backend actually reported.
  const { data, isLoading } = useActiveAlerts();
  const alerts: any[] = data?.all ?? [];

  const filtered = useMemo(
    () =>
      alerts
        .filter((a) => filterLevel === 'all' || a.level === filterLevel)
        .filter((a) => filterStatus === 'all' || a.status === filterStatus)
        .sort((a, b) => {
          if (sortBy === 'risk') return (b.risk_score ?? 0) - (a.risk_score ?? 0);
          if (sortBy === 'farmers') return (b.affected_farmers ?? 0) - (a.affected_farmers ?? 0);
          return new Date(b.issued_at ?? 0).getTime() - new Date(a.issued_at ?? 0).getTime();
        }),
    [alerts, filterLevel, filterStatus, sortBy],
  );

  return (
    <div className="min-h-screen bg-subtle">
      <div className="p-3 md:p-6">
        {/* Filters */}
        <div className="bg-surface border border-line rounded-lg md:rounded-xl p-3 md:p-4 mb-4 md:mb-6 flex flex-col gap-3 md:gap-4">
          <div className="flex items-center gap-2 text-muted">
            <Filter className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs md:text-sm font-medium">Filters:</span>
          </div>

          <div className="flex gap-2 flex-wrap">
            {['all', ...allLevels].map(level => (
              <button
                key={level}
                onClick={() => setFilterLevel(level as any)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filterLevel === level
                    ? 'bg-forest-700 text-white border-forest-700'
                    : 'bg-subtle text-muted border-line hover:border-line-strong'
                }`}
              >
                {level === 'all' ? 'All' : level.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-line hidden md:block" />

          <div className="flex gap-2 flex-wrap">
            {[['all', 'All'], ['active', 'Active'], ['acknowledged', 'Ack.'], ['resolved', 'Resolved']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilterStatus(val)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                  filterStatus === val
                    ? 'bg-stone-700 text-white border-stone-700'
                    : 'bg-subtle text-muted border-line hover:border-line-strong'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="md:ml-auto flex items-center gap-2">
            <SortAsc className="w-4 h-4 text-faint hidden md:block" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="text-xs md:text-sm bg-subtle border border-line rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-forest-400"
            >
              <option value="risk">Risk</option>
              <option value="date">Date</option>
              <option value="farmers">Farmers</option>
            </select>
          </div>
        </div>

        {/* Summary row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mb-4 md:mb-6">
          {allLevels.map(level => {
            const count = alerts.filter(a => a.level === level).length;
            const colors: Record<AlertLevel, string> = {
              critical: 'bg-red-50 border-red-200 text-red-700',
              high: 'bg-orange-50 border-orange-200 text-orange-700',
              medium: 'bg-yellow-50 border-yellow-200 text-yellow-700',
              low: 'bg-green-50 border-green-200 text-green-700',
            };
            return (
              <button
                key={level}
                onClick={() => setFilterLevel(filterLevel === level ? 'all' : level)}
                className={`rounded-lg md:rounded-xl border p-2 md:p-3 text-left transition-all hover:shadow-sm ${colors[level]} ${filterLevel === level ? 'ring-2 ring-offset-1' : ''}`}
              >
                <div className="text-xl md:text-2xl font-bold">{count}</div>
                <div className="text-xs font-semibold uppercase tracking-wide opacity-80 truncate">{level}</div>
              </button>
            );
          })}
        </div>

        {/* Alert list */}
        {isLoading ? (
          <div className="bg-surface rounded-lg md:rounded-xl border border-line p-6 md:p-12 text-center text-faint">
            Loading alerts…
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-surface rounded-lg md:rounded-xl border border-line p-6 md:p-12 text-center text-faint">
            No alerts match your current filters.
          </div>
        ) : (
          <div className="space-y-2 md:space-y-3">
            {filtered.map(alert => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
