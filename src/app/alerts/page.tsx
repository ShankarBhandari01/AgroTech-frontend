'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import AlertCard from '@/components/AlertCard';
import { alerts } from '@/lib/data';
import { AlertLevel, InterventionType } from '@/types';
import { Filter, SortAsc } from 'lucide-react';

const allLevels: AlertLevel[] = ['critical', 'high', 'medium', 'low'];
const allTypes: InterventionType[] = ['pest_control', 'irrigation', 'fertilizer', 'disease_management', 'harvest_advisory', 'credit_support'];

export default function AlertsPage() {
  const [filterLevel, setFilterLevel] = useState<AlertLevel | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'risk' | 'date' | 'farmers'>('risk');

  const filtered = alerts
    .filter(a => filterLevel === 'all' || a.level === filterLevel)
    .filter(a => filterStatus === 'all' || a.status === filterStatus)
    .sort((a, b) => {
      if (sortBy === 'risk') return b.risk_score - a.risk_score;
      if (sortBy === 'farmers') return b.affected_farmers - a.affected_farmers;
      return new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime();
    });

  return (
    <div className="min-h-screen bg-stone-50">
      <Header title="Alert Management" subtitle={`${filtered.length} alerts · Season 2026A`} />

      <div className="p-3 md:p-6">
        {/* Filters */}
        <div className="bg-white border border-stone-200 rounded-lg md:rounded-xl p-3 md:p-4 mb-4 md:mb-6 flex flex-col gap-3 md:gap-4">
          <div className="flex items-center gap-2 text-stone-500">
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
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-300'
                }`}
              >
                {level === 'all' ? 'All' : level.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-stone-200 hidden md:block" />

          <div className="flex gap-2 flex-wrap">
            {[['all', 'All'], ['active', 'Active'], ['acknowledged', 'Ack.'], ['resolved', 'Resolved']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilterStatus(val)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                  filterStatus === val
                    ? 'bg-stone-700 text-white border-stone-700'
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="md:ml-auto flex items-center gap-2">
            <SortAsc className="w-4 h-4 text-stone-400 hidden md:block" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="text-xs md:text-sm bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-forest-400"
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
        {filtered.length === 0 ? (
          <div className="bg-white rounded-lg md:rounded-xl border border-stone-200 p-6 md:p-12 text-center text-stone-400">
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
