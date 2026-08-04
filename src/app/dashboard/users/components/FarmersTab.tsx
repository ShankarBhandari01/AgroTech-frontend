'use client';

import React, { useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRankedFarmersQuery } from '@/lib/queries/dashboard/dashboard';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { FarmerProfileModal } from '@/components/admin-dashboard/farmers/farmer-profile/FarmerProfileModal';
import { UserComposer } from '@/app/dashboard/users/components/UserComposer';
import { Farmer } from '@/types';
import { RoleEnum } from '@/lib/core/useRBAC';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { useHighRiskAlerts } from '@/hooks/useHighRiskAlerts';
import { FarmersFilterBar } from '@/app/dashboard/farmers/components/FarmersFilterBar';
import { FarmersTable } from '@/app/dashboard/farmers/components/FarmersTable';
import { Pagination } from '@/components/ui/Pagination';

/**
 * Farmer directory + ML risk workspace, hosted as a tab inside User Management (Phase 1 of the
 * consolidation — one hub for every user type). Reuses the existing ranked-farmers query, table,
 * filter bar, and the FarmerProfileModal (which carries the live ML prediction pipeline), so no
 * domain functionality is rebuilt; it just lives under User Management now.
 */
export function FarmersTab() {
  const { data: user } = useCurrentUser();
  const userRoleNames = (user?.roles || []).map((r: any) =>
    typeof r === 'string' ? r.toUpperCase() : (r?.name ?? r?.role?.name ?? '').toUpperCase());
  const isAdmin = userRoleNames.includes(RoleEnum.SUPER_ADMIN) || userRoleNames.includes(RoleEnum.ADMIN);
  const isFieldAgent = userRoleNames.includes('EXTENSION_WORKER') || userRoleNames.includes('EXTENSION_AGENT') || userRoleNames.includes('FIELD_AGENT');

  const [activeTab, setActiveTab] = useState<'all' | 'high_risk' | 'pending'>('all');
  const [lgaFilter, setLgaFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Map the tab to API query params.
  let effectiveStatusFilter = statusFilter;
  let isHighRisk = false;
  if (activeTab === 'pending') effectiveStatusFilter = 'PENDING';
  else if (activeTab === 'high_risk') { isHighRisk = true; effectiveStatusFilter = statusFilter || 'APPROVED'; }
  else effectiveStatusFilter = statusFilter || 'ALL_FARMERS';

  const createdByFilter = isFieldAgent ? user?.id : undefined;

  const { data: queryResult, isLoading, error, refetch } = useRankedFarmersQuery(
    lgaFilter, effectiveStatusFilter, page, limit, isHighRisk, createdByFilter, { enabled: !!user },
  );
  const farmers = queryResult?.data || [];
  const pagination = queryResult?.pagination;

  const { recentAlert } = useHighRiskAlerts(activeTab, refetch);

  const onTab = (tab: 'all' | 'high_risk' | 'pending') => { setActiveTab(tab); setPage(1); };
  const onLga = (val: string) => { setLgaFilter(val); setPage(1); };
  const onStatus = (val: string) => { setStatusFilter(val); setPage(1); };

  return (
    <PermissionGuard
      resource="farmers"
      action="read"
      fallback={
        <div className="min-h-[40vh] flex flex-col items-center justify-center p-8 text-center bg-surface rounded-3xl border border-line shadow-sm">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-4 border border-rose-100 shadow-sm">
            <Bell className="w-8 h-8 text-rose-600" />
          </div>
          <h3 className="text-xl font-bold text-content mb-2">Access Restricted</h3>
          <p className="text-sm text-muted max-w-md">You do not have permission to view farmer records.</p>
        </div>
      }
    >
      <div className="space-y-6 animate-fade-in">
        <AnimatePresence>
          {recentAlert && (
            <motion.div
              initial={{ opacity: 0, y: -50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: -50, x: '-50%' }}
              className="fixed top-6 left-1/2 z-50 bg-rose-950 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-rose-800/50"
            >
              <div className="bg-rose-500/20 p-2 rounded-full"><Bell className="w-5 h-5 text-rose-400 animate-pulse" /></div>
              <div>
                <h4 className="font-semibold text-sm">High Risk Detected</h4>
                <p className="text-xs text-rose-200">{recentAlert.farmerName} crossed threshold (Score: {recentAlert.riskScore})</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <FarmersFilterBar
          isAdmin={isAdmin}
          isFieldAgent={isFieldAgent}
          activeTab={activeTab}
          onTabChange={onTab}
          lgaFilter={lgaFilter}
          onLgaFilterChange={onLga}
          statusFilter={statusFilter}
          onStatusFilterChange={onStatus}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          totalCount={pagination?.total || farmers.length}
        />

        <FarmersTable
          farmers={farmers}
          isLoading={isLoading}
          error={error}
          activeTab={activeTab}
          onSelectFarmer={setSelectedFarmer}
          lgaFilter={lgaFilter}
          onLgaFilterChange={onLga}
          statusFilter={statusFilter}
          onStatusFilterChange={onStatus}
        />

        {pagination && (
          <Pagination
            page={page}
            limit={limit}
            total={pagination.total}
            totalPages={pagination.totalPages}
            hasNextPage={pagination.hasNextPage}
            hasPreviousPage={pagination.hasPreviousPage}
            onPageChange={setPage}
            dataLength={farmers.length}
          />
        )}

        <PermissionGuard resource="farmers" action="create">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="md:hidden fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-primary text-white shadow-xl shadow-emerald-600/30 flex items-center justify-center hover:bg-primary active:scale-95 transition-all"
          >
            <Plus className="w-6 h-6" />
          </button>
        </PermissionGuard>

        {selectedFarmer && (
          <FarmerProfileModal farmer={selectedFarmer} onClose={() => { setSelectedFarmer(null); refetch(); }} />
        )}
        {/* Unified creation: farmer registration goes through the single UserComposer preset to FARMER
            (auto-selected, role-picker skipped) — same flow/endpoint as every other user type. */}
        <UserComposer open={isAddModalOpen} onClose={() => { setIsAddModalOpen(false); refetch(); }} initialRoles={['FARMER']} />
      </div>
    </PermissionGuard>
  );
}
