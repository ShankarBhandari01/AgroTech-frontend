'use client';

import { useEffect, useState } from 'react';
import {
  Users, MapPin, ChevronDown,
  Search, Plus, MoreVertical, ChevronLeft, ChevronRight,
  Calendar, Ruler, Sprout, Clock, AlertTriangle,
  ClipboardList, type LucideIcon,
  Loader2, X,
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

export interface Advisory {
  title: string;
  date: string;
  tag: string;
  icon: LucideIcon;
}

export const cropStyles: Record<string, string> = {
  Maize: 'bg-emerald-50 text-emerald-700',
  Groundnut: 'bg-emerald-50 text-emerald-700',
  Rice: 'bg-rose-50 text-rose-600',
  Tomato: 'bg-rose-50 text-rose-600',
  Cowpea: 'bg-emerald-50 text-emerald-700',
  Millet: 'bg-amber-50 text-amber-700',
  Sesame: 'bg-stone-100 text-stone-600',
  Cassava: 'bg-orange-50 text-orange-700',
  Vegetables: 'bg-emerald-50 text-emerald-700',
  Pepper: 'bg-stone-100 text-stone-600',
  Cocoyam: 'bg-stone-100 text-stone-600',
};

export const stats: Stat[] = [
  { label: 'Total Farmers', value: '12,643', delta: '+12.5% from last month', icon: Users },
  { label: 'Active Farmers', value: '9,782', delta: '+8.3% from last month', icon: Sprout },
  { label: 'New This Month', value: '1,243', delta: '+15.2% from last month', icon: Sprout },
  { label: 'States Covered', value: '24', delta: '+2 new states', icon: MapPin },
];

export const advisories: Advisory[] = [
  { title: 'Fall Armyworm Alert', date: 'May 28, 2025', tag: 'Maize', icon: AlertTriangle },
  { title: 'Planting Season Advisory', date: 'May 20, 2025', tag: 'General', icon: ClipboardList },
];

export const detailTabs = ['Overview', 'Farm Info', 'Activity'];


function getCropStyle(crop: string) {
  return cropStyles[crop] || 'bg-stone-100 text-stone-600';
}
export function StatusPill({ status }: { status: FarmerStatus }) {
  const styles = status === 'Active'
    ? 'bg-emerald-50 text-emerald-700'
    : 'bg-amber-50 text-amber-700';
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles}`}>
      {status}
    </span>
  );
}

export function StatCard({ label, value, delta, icon: Icon }: Stat) {
  return (
    <div className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
        <Icon className="h-5 w-5 text-emerald-600" />
      </div>
      <div>
        <p className="text-sm text-stone-500">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold text-stone-900">{value}</p>
        <p className="mt-0.5 text-xs font-medium text-emerald-600">{delta}</p>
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
}

function FarmersTable({
  farmers,
  selected,
  onSelect,
  onAddFarmerClick,
  pagination,
  onPageChange,
}: FarmersTableProps) {
  const [query, setQuery] = useState('');
  const filtered = farmers.filter((f) =>
    `${f.firstName} ${f.lastName} ${f.phone} ${f.lga}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-stone-900">Farmers</h2>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search farmers by name, phone, or LGA..."
            className="w-full rounded-lg border border-stone-200 bg-stone-50/60 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-stone-200 px-3.5 py-2.5 text-sm text-stone-600 hover:bg-stone-50">
          All States
          <ChevronDown className="h-4 w-4 text-stone-400" />
        </button>
        <button
          onClick={onAddFarmerClick}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Farmer
        </button>
      </div>

      <div className="mt-5 overflow-x-auto overflow-y-visible">
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs font-medium uppercase tracking-wide text-stone-400">
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Farmer</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Phone Number</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">State</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">LGA</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Crops</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Status</th>
              <th className="pb-3 font-medium normal-case text-sm" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-stone-400">
                  No farmers found.
                </td>
              </tr>
            )}
            {filtered.map((f) => (
              <tr
                key={f.id}
                onClick={() => onSelect(f)}
                className={`cursor-pointer text-sm transition-colors ${selected?.id === f.id ? 'bg-emerald-50/60' : 'hover:bg-stone-50'
                  }`}
              >
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <img src={f.profilePicture} alt={f.firstName + f.lastName} className="h-9 w-9 rounded-full object-cover" />
                    <div>
                      <p className="font-medium text-stone-800">{f.firstName} {f.lastName}</p>
                      <p className="text-xs text-stone-400">{f.age} years</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-4 text-stone-600">{f.phone}</td>
                <td className="py-3 pr-4 text-stone-600">{f.state}</td>
                <td className="py-3 pr-4 text-stone-600">{f.lga}</td>
                <td className="py-3 pr-4">
                  <div className="group relative flex flex-wrap gap-1.5 items-center">
                    {/* show first 2 crops only */}
                    {f.crops.slice(0, 2).map((c) => (
                      <span
                        key={c}
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${getCropStyle(c)}`}
                      >
                        {c}
                      </span>
                    ))}

                    {/* overflow indicator */}
                    {f.crops.length > 2 && (
                      <span className="text-xs text-stone-500 cursor-default">
                        +{f.crops.length - 2}
                      </span>
                    )}

                    {/* hover popup */}
                    {f.crops.length > 0 && (
                      <div
                        className="
                                absolute z-20 hidden min-w-[180px]
                                rounded-lg border border-stone-100 bg-white p-2 shadow-md
                                group-hover:block
                                top-8 left-1/2 -translate-x-1/2
                                sm:left-auto sm:right-0 sm:translate-x-0
                              "
                      >
                        <p className="mb-1 text-[10px] uppercase tracking-wide text-stone-400">
                          All crops
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {f.crops.map((c) => (
                            <span
                              key={c}
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${getCropStyle(c)}`}
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <StatusPill status={f.status} />
                </td>
                <td className="py-3 text-right">
                  <button className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && (
        <div className="mt-5 flex items-center justify-between text-sm text-stone-500">
          <p>
            {pagination.total === 0
              ? 'No farmers to display'
              : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )} of ${pagination.total}`}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={!pagination.hasPreviousPage}
              className="rounded-md p-1.5 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from(
              { length: pagination.totalPages },
              (_, i) => i + 1
            )
              .filter((page) => {
                return (
                  page === 1 ||
                  page === pagination.totalPages ||
                  Math.abs(page - pagination.page) <= 1
                );
              })
              .map((page, index, arr) => (
                <div key={page} className="flex items-center">
                  {index > 0 && arr[index - 1] !== page - 1 && (
                    <span className="px-2 text-stone-400">...</span>
                  )}

                  <button
                    onClick={() => onPageChange(page)}
                    disabled={page === pagination.page}
                    className={`h-8 w-8 rounded-md text-sm font-medium ${page === pagination.page
                      ? 'bg-emerald-600 text-white'
                      : 'text-stone-600 hover:bg-stone-100'
                      }`}
                  >
                    {page}
                  </button>
                </div>
              ))}

            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={!pagination.hasNextPage}
              className="rounded-md p-1.5 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className="flex items-center gap-2 text-stone-500">
        <Icon className="h-4 w-4" />
        {label}
      </dt>
      <dd className="font-medium text-stone-800">{value}</dd>
    </div>
  );
}


const PAGE_SIZE = 5;
const FarmerPage = () => {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Farmer | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const {
    data,
    isPending,
    isError,
    error,
  } = useFarmersQuery({
    page,
    limit: PAGE_SIZE,
  });

  const farmers = data?.data ?? [];
  const pagination = data?.pagination;

  // Keep selected farmer valid when page changes
  useEffect(() => {
    if (!farmers.length) {
      setSelected(null);
      return;
    }

    setSelected((current) => {
      if (!current) return farmers[0];
      return farmers.find((farmer: Farmer) => farmer.id === current.id) ?? current;
    });
  }, [farmers]);

  function handleSelectFarmer(farmer: Farmer) {
    setSelected(farmer);
    setIsProfileOpen(true);
  }

  function handleAddFarmer(farmer: Farmer) {
    setSelected(farmer);
    setIsAddOpen(false);
    setIsProfileOpen(true);
  }

  const handlePageChange = (newPage: number) => {
    if (!pagination) return;
    if (newPage < 1 || newPage > pagination.totalPages) return;
    setPage(newPage);
  };

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-screen items-center justify-center text-red-500">
        {error instanceof Error ? error.message : 'Failed to load farmers'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">

      <main className="px-6 pb-6 lg:px-3 space-y-6">

        {/* STATS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <StatCard key={s.label} {...s} />
          ))}
        </div>

        <div className="bg-white border border-stone-100 rounded-2xl p-6">
          <FarmersTable
            farmers={farmers}
            selected={selected}
            onSelect={handleSelectFarmer}
            pagination={pagination}
            onPageChange={handlePageChange}
            onAddFarmerClick={() => setIsAddOpen(true)}
          />
        </div>
      </main>

      <AddFarmerModal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={handleAddFarmer}
      />

      {isProfileOpen && selected && (
        <FarmerProfileModal
          farmer={selected}
          onClose={() => setIsProfileOpen(false)}
        />
      )}
    </div>
  );
};

export default FarmerPage;