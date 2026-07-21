import React from 'react';
import { Search, Filter, Users, AlertTriangle, CheckCircle2, Clock, Plus } from 'lucide-react';
import { PermissionGuard } from '@/components/auth/PermissionGuard';

interface FarmersFilterBarProps {
  isAdmin: boolean;
  isFieldAgent: boolean;
  activeTab: 'all' | 'high_risk' | 'pending';
  onTabChange: (tab: 'all' | 'high_risk' | 'pending') => void;
  lgaFilter: string;
  onLgaFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onOpenAddModal: () => void;
  totalCount?: number;
}

function StatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-stone-500 mb-1">{title}</p>
        <p className="text-3xl font-bold text-stone-900">{value ?? '—'}</p>
      </div>
      <div className={`p-3 rounded-xl ${bg}`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
    </div>
  );
}

export function FarmersFilterBar({
  isAdmin,
  isFieldAgent,
  activeTab,
  onTabChange,
  lgaFilter,
  onLgaFilterChange,
  statusFilter,
  onStatusFilterChange,
  onOpenAddModal,
  totalCount = 0,
}: FarmersFilterBarProps) {
  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            {isFieldAgent && !isAdmin ? 'My Farmers' : 'Farmer Directory'}
          </h1>
          <p className="text-stone-500 text-sm mt-0.5">
            {isFieldAgent && !isAdmin 
              ? 'Manage farmers you have registered in the field.'
              : 'Review vulnerability scores, location metrics, and verification statuses.'}
          </p>
        </div>

        <PermissionGuard resource="farmers" action="manage">
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 transition-colors self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Register Farmer
          </button>
        </PermissionGuard>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Farmers" value={totalCount} icon={Users} color="text-blue-600" bg="bg-blue-50" />
        <StatCard title="High Risk" value={activeTab === 'high_risk' ? totalCount : 'Alerts'} icon={AlertTriangle} color="text-rose-600" bg="bg-rose-50" />
        <StatCard title="New Requests" value={activeTab === 'pending' ? totalCount : 'Pending'} icon={Clock} color="text-amber-600" bg="bg-amber-50" />
        <StatCard title="Active Status" value="Verified" icon={CheckCircle2} color="text-emerald-600" bg="bg-emerald-50" />
      </div>

      {/* Tab Filter Pills */}
      {isAdmin && (
        <div className="flex items-center gap-2 bg-stone-100 p-1.5 rounded-xl max-w-fit border border-stone-200">
          <button
            onClick={() => onTabChange('all')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'all'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            All Farmers
          </button>
          <button
            onClick={() => onTabChange('high_risk')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'high_risk'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-rose-600'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            High Risk
            <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeTab === 'high_risk' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700'}`}>
              !
            </span>
          </button>
          <button
            onClick={() => onTabChange('pending')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'pending'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-stone-600 hover:text-amber-600'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            New Requests
            <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeTab === 'pending' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>
              New
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
