'use client';

import React, { useState } from 'react';
import { useRankedFarmersQuery, useUpdateUserMutation, useUpdateUserStatusMutation, useDeleteUserMutation, useAdminRevokeSessionMutation } from '@/lib/queries/dashboard/dashboard';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { Bell, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { FarmerProfileModal } from '@/components/admin-dashboard/farmers/farmer-profile/FarmerProfileModal';
import { AddFarmerModal } from '@/components/admin-dashboard/farmers/add-farmers/add-farmer.modal';
import { Farmer } from '@/types';
import { RoleEnum } from '@/lib/core/useRBAC';
import { PermissionGuard } from '@/components/auth/PermissionGuard';

import { useHighRiskAlerts } from '@/hooks/useHighRiskAlerts';
import { FarmersFilterBar } from './components/FarmersFilterBar';
import { FarmersTable } from './components/FarmersTable';
import { Pagination } from '@/components/ui/Pagination';

export default function RankedFarmersPage() {
  const { data: user } = useCurrentUser();
  const userRoleNames = (user?.roles || []).map((r: any) => r.role?.name?.toUpperCase() || '');
  const isAdmin = userRoleNames.includes(RoleEnum.SUPER_ADMIN) || userRoleNames.includes(RoleEnum.ADMIN);
  const isFieldAgent = userRoleNames.includes(RoleEnum.EXTENSION_WORKER) || userRoleNames.includes('FIELD_AGENT');

  const updateUserMutation = useUpdateUserMutation();
  const updateStatusMutation = useUpdateUserStatusMutation();
  const deleteUserMutation = useDeleteUserMutation();
  const revokeSessionMutation = useAdminRevokeSessionMutation();

  const [activeTab, setActiveTab] = useState<'all' | 'high_risk' | 'pending'>('all');
  const [lgaFilter, setLgaFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  
  // Modals state
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  // Map tab state to API query parameters
  let effectiveStatusFilter = statusFilter;
  let isHighRisk = false;

  if (activeTab === 'pending') {
    effectiveStatusFilter = 'PENDING';
  } else if (activeTab === 'high_risk') {
    isHighRisk = true;
    effectiveStatusFilter = statusFilter || 'APPROVED'; // Typically high risk implies approved
  } else if (activeTab === 'all') {
    effectiveStatusFilter = statusFilter || 'ALL_FARMERS';
  }

  const { data: queryResult, isLoading, error, refetch } = useRankedFarmersQuery(
    lgaFilter, 
    effectiveStatusFilter, 
    page, 
    limit, 
    isHighRisk 
  );

  const farmers = queryResult?.data || [];
  const pagination = queryResult?.pagination;

  // Real-time alerts hook
  const { recentAlert } = useHighRiskAlerts(activeTab, refetch);

  const handleTabChange = (tab: 'all' | 'high_risk' | 'pending') => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleLgaFilterChange = (val: string) => {
    setLgaFilter(val);
    setPage(1);
  };

  const handleStatusFilterChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  return (
    <PermissionGuard 
      resource="farmers" 
      action="read" 
      fallback={
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center bg-white rounded-3xl border border-stone-200 shadow-sm m-8">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-4 border border-rose-100 shadow-sm">
            <Bell className="w-8 h-8 text-rose-600" />
          </div>
          <h3 className="text-xl font-bold text-stone-900 mb-2">Access Restricted</h3>
          <p className="text-sm text-stone-500 max-w-md">
            You do not have permission to view farmer records. Contact your system administrator if you require access to this module.
          </p>
        </div>
      }
    >
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          
          {/* Real-time Notification Toast */}
          <AnimatePresence>
            {recentAlert && (
              <motion.div
                initial={{ opacity: 0, y: -50, x: '-50%' }}
                animate={{ opacity: 1, y: 0, x: '-50%' }}
                exit={{ opacity: 0, y: -50, x: '-50%' }}
                className="fixed top-6 left-1/2 z-50 bg-rose-950 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-rose-800/50"
              >
                <div className="bg-rose-500/20 p-2 rounded-full">
                  <Bell className="w-5 h-5 text-rose-400 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">High Risk Detected</h4>
                  <p className="text-xs text-rose-200">
                    {recentAlert.farmerName} crossed threshold (Score: {recentAlert.riskScore})
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <FarmersFilterBar 
            isAdmin={isAdmin}
            isFieldAgent={isFieldAgent}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            lgaFilter={lgaFilter}
            onLgaFilterChange={handleLgaFilterChange}
            statusFilter={statusFilter}
            onStatusFilterChange={handleStatusFilterChange}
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
            onLgaFilterChange={handleLgaFilterChange}
            statusFilter={statusFilter}
            onStatusFilterChange={handleStatusFilterChange}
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
        </div>
        
        {/* Field Agent Mobile FAB */}
        <PermissionGuard resource="farmers" action="manage">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="md:hidden fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-600/30 flex items-center justify-center hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Plus className="w-6 h-6" />
          </button>
        </PermissionGuard>

        {/* Modals - Farmer Slide-Over Drawer */}
        {selectedFarmer && (
          <FarmerProfileModal 
            farmer={selectedFarmer} 
            onClose={() => {
              setSelectedFarmer(null);
              refetch();
            }} 
          />
        )}
        
        <AddFarmerModal 
          open={isAddModalOpen} 
          onClose={() => {
            setIsAddModalOpen(false);
            refetch();
          }} 
        />
      </div>
    </PermissionGuard>
  );
}