'use client';

import { useState } from 'react';
import {
  Users, MapPin, ChevronDown, Search, Plus, MoreVertical, 
  ChevronLeft, ChevronRight, Sprout, AlertTriangle, ClipboardList, 
  type LucideIcon, Loader2, Edit2, Trash2, ShieldOff, CheckCircle2, XCircle
} from 'lucide-react';
import { AddFarmerModal } from './add-farmers/add-farmer.modal';
import { Farmer, FarmerStatus, Pagination } from '@/types';
import { useFarmersQuery } from '@/lib/queries/farmers/farmers';
import { FarmerProfileModal } from './farmer-profile/FarmerProfileModal';

export interface Stat {
  label: string;
  value: string;
  delta: string;
  icon: LucideIcon;
}

export const cropStyles: Record<string, string> = {
  Maize: 'bg-primary-soft text-primary-strong border border-primary/25',
  Groundnut: 'bg-primary-soft text-primary-strong border border-primary/25',
  Rice: 'bg-critical-soft text-critical border border-critical/25',
  Tomato: 'bg-critical-soft text-critical border border-critical/25',
  Cowpea: 'bg-primary-soft text-primary-strong border border-primary/25',
  Millet: 'bg-warning-soft text-warning border border-warning/25',
  Sesame: 'bg-subtle text-muted border border-line',
  Cassava: 'bg-warning-soft text-warning border border-warning/25',
  Vegetables: 'bg-primary-soft text-primary-strong border border-primary/25',
  Pepper: 'bg-subtle text-muted border border-line',
  Cocoyam: 'bg-subtle text-muted border border-line',
};

export interface Advisory {
  title: string;
  date: string;
  tag: string;
  icon: LucideIcon;
}

export const advisories: Advisory[] = [
  { title: 'Fall Armyworm Alert', date: 'May 28, 2025', tag: 'Maize', icon: AlertTriangle },
  { title: 'Planting Season Advisory', date: 'May 20, 2025', tag: 'General', icon: ClipboardList },
];

export const stats: Stat[] = [
  { label: 'Total Farmers', value: '12,643', delta: '+12.5% from last month', icon: Users },
  { label: 'Active Farmers', value: '9,782', delta: '+8.3% from last month', icon: Sprout },
  { label: 'New This Month', value: '1,243', delta: '+15.2% from last month', icon: Sprout },
  { label: 'States Covered', value: '24', delta: '+2 new states', icon: MapPin },
];

function getCropStyle(crop: string) {
  return cropStyles[crop] || 'bg-subtle text-muted border border-line';
}

export function InfoRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value?: string; }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="flex items-center gap-2 text-muted">
        <Icon className="h-4 w-4" />
        {label}
      </dt>
      <dd className="font-medium text-content">{value}</dd>
    </div>
  );
}

export function StatusPill({ status }: { status: FarmerStatus }) {
  const styles = status === 'Active' ? 'bg-primary-soft text-primary-strong' : 'bg-warning-soft text-warning';
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles}`}>
      {status}
    </span>
  );
}

export function StatCard({ label, value, delta, icon: Icon }: Stat) {
  return (
    <div className="bg-surface rounded-xl border border-line shadow-sm p-5 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-muted mb-1">{label}</p>
        <p className="text-3xl font-bold text-content">{value}</p>
        <p className="mt-1 text-xs font-medium text-primary">{delta}</p>
      </div>
      <div className="p-3 rounded-xl bg-primary-soft">
        <Icon className="h-6 w-6 text-primary" />
      </div>
    </div>
  );
}

interface FarmersTableProps {
  farmers: Farmer[];
  selected: Farmer | null;
  pagination?: Pagination;
  onPageChange: (page: number) => void;
  onSelect: (farmer: Farmer) => void;
  onAddFarmerClick: () => void;
  isFetching?: boolean;
}

function FarmersTable({
  farmers, selected, onSelect, onAddFarmerClick, pagination, onPageChange, isFetching,
}: FarmersTableProps) {
  const [query, setQuery] = useState('');
  const filtered = farmers.filter((f) =>
    `${f.firstName} ${f.lastName} ${f.phone} ${f.lga}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="bg-surface rounded-xl border border-line shadow-sm overflow-hidden animate-in fade-in duration-300">
      {/* Filters */}
      <div className="p-5 border-b border-line flex flex-col sm:flex-row justify-between items-center gap-4 bg-subtle/50">
        <div className="relative w-full sm:max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-faint" />
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search farmers by name, phone, or LGA..."
            className="block w-full rounded-lg border border-line bg-surface py-2.5 pl-10 pr-4 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-muted hover:bg-subtle focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors">
            All States
            <ChevronDown className="h-4 w-4 text-faint" />
          </button>
          <button
            onClick={onAddFarmerClick}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-fg shadow-sm hover:bg-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Farmer
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line">
          <thead className="bg-subtle">
            <tr>
              <th className="py-3.5 pl-6 pr-3 text-left text-xs font-semibold text-muted uppercase tracking-wider">Farmer</th>
              <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Phone Number</th>
              <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Location</th>
              <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Crops</th>
              <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
              <th className="relative py-3.5 pl-3 pr-6"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {isFetching ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <Users className="mx-auto h-10 w-10 text-faint mb-3" />
                  <h3 className="text-sm font-medium text-content">No farmers found</h3>
                  <p className="mt-1 text-sm text-muted">Adjust your search to find what you&apos;re looking for.</p>
                </td>
              </tr>
            ) : (
              filtered.map((f) => (
                <tr
                  key={f.id}
                  onClick={() => onSelect(f)}
                  className={`cursor-pointer transition-colors group ${selected?.id === f.id ? 'bg-primary-soft/50' : 'hover:bg-subtle'}`}
                >
                  <td className="whitespace-nowrap py-4 pl-6 pr-3">
                    <div className="flex items-center">
                      <div className="relative h-10 w-10 flex-shrink-0">
                        <img src={f.profilePicture} alt={f.firstName + f.lastName} className="h-10 w-10 rounded-full object-cover border border-line" />
                      </div>
                      <div className="ml-4">
                        <div className="font-medium text-content">{f.firstName} {f.lastName}</div>
                        <div className="text-muted text-xs mt-0.5">{f.age} years old</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-muted text-sm">{f.phone}</td>
                  <td className="whitespace-nowrap px-3 py-4">
                    <div className="text-content text-sm">{f.lga}</div>
                    <div className="text-muted text-xs mt-0.5">{f.state} State</div>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex flex-wrap gap-1.5 items-center">
                      {f.crops?.slice(0, 2).map((c) => (
                        <span key={c} className={`rounded-md px-2 py-1 text-xs font-medium ${getCropStyle(c)}`}>{c}</span>
                      ))}
                      {f.crops!.length > 2 && (
                        <span className="rounded-md bg-subtle border border-line px-2 py-1 text-xs font-medium text-muted">
                          +{f.crops!.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${f.status === 'Active' ? 'bg-primary-soft text-primary-strong border-primary/25' : 'bg-warning-soft text-warning border-warning/25'}`}>
                      {f.status === 'Active' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                      {f.status}
                    </span>
                  </td>
                  <td className="relative whitespace-nowrap py-4 pl-3 pr-6 text-right text-sm font-medium">
                    <div className="flex items-center justify-end">
                      <button className="text-faint hover:text-primary p-1 transition-colors">
                        <MoreVertical className="h-5 w-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="flex items-center justify-between border-t border-line bg-subtle px-6 py-3">
          <div className="flex flex-1 items-center justify-between">
            <p className="text-sm text-muted">
              Showing <span className="font-medium">{filtered.length > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}</span> to <span className="font-medium">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of <span className="font-medium">{pagination.total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onPageChange(pagination.page - 1)}
                disabled={pagination.page === 1 || isFetching}
                className="px-3 py-1.5 text-sm font-medium text-muted bg-surface border border-line-strong rounded-lg hover:bg-subtle disabled:opacity-50 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                onClick={() => onPageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages || isFetching}
                className="px-3 py-1.5 text-sm font-medium text-muted bg-surface border border-line-strong rounded-lg hover:bg-subtle disabled:opacity-50 transition-colors flex items-center gap-1"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const PAGE_SIZE = 5;

export default function FarmerPage() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const { data, isPending, isFetching, isError, error } = useFarmersQuery({ page, limit: PAGE_SIZE });

  const farmers = data?.data ?? [];
  const pagination = data?.meta;

  // Selection is derived from the current page: the row matching the selected id, falling back to
  // the first farmer. Storing the whole farmer object in state via an effect meant the detail pane
  // kept rendering a stale copy (from before a refetch) until the effect caught up.
  const selected: Farmer | null =
    farmers.find((farmer: Farmer) => farmer.id === selectedId) ?? farmers[0] ?? null;

  function handleSelectFarmer(farmer: Farmer) {
    setSelectedId(farmer.id ?? null);
    setIsProfileOpen(true);
  }

  function handlePageChange(newPage: number) {
    if (!pagination) return;
    if (newPage < 1 || newPage > pagination.totalPages) return;
    setPage(newPage);
  }

  if (isPending && !isFetching) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center text-critical">
        <AlertTriangle className="h-8 w-8 mr-2" />
        {error instanceof Error ? error.message : 'Failed to load farmers'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-subtle pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Header Actions & Title can go here, but keeping consistent with UsersPage */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <StatCard key={s.label} {...s} />
          ))}
        </div>

        <FarmersTable
          farmers={farmers}
          selected={selected}
          onSelect={handleSelectFarmer}
          pagination={pagination}
          onPageChange={handlePageChange}
          onAddFarmerClick={() => setIsAddOpen(true)}
          isFetching={isFetching}
        />
      </div>

      <AddFarmerModal open={isAddOpen} onClose={() => setIsAddOpen(false)} />
      {isProfileOpen && selected && <FarmerProfileModal farmer={selected} onClose={() => setIsProfileOpen(false)} />}
    </div>
  );
}