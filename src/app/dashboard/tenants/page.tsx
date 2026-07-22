'use client';

import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Users,
  CheckCircle2,
  AlertTriangle,
  MoreVertical,
  Edit3,
  Power,
  Trash2,
  Globe,
  ShieldAlert,
  Loader2,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useTenantsManageQuery,
  useCreateTenantMutation,
  useUpdateTenantMutation,
  useUpdateTenantStatusMutation,
  useDeleteTenantMutation,
} from '@/lib/queries/dashboard/dashboard';
import { useConfirm } from '@/components/dialog-box/ConfirmDialogProvider';
import { useRBAC, RoleEnum } from '@/lib/core/useRBAC';

export default function TenantsManagementPage() {
  const { hasRole } = useRBAC();
  const { confirm } = useConfirm();

  // Filters & Pagination State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<any | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    type: 'COMPANY',
  });

  // Queries & Mutations
  const { data: tenantsResponse, isLoading, isError } = useTenantsManageQuery(
    statusFilter,
    typeFilter,
    page,
    limit,
    search
  );

  const createTenantMutation = useCreateTenantMutation();
  const updateTenantMutation = useUpdateTenantMutation();
  const updateStatusMutation = useUpdateTenantStatusMutation();
  const deleteTenantMutation = useDeleteTenantMutation();

  const tenants = tenantsResponse?.data || [];
  const pagination = tenantsResponse?.pagination || { total: 0, totalPages: 1 };

  // Calculate Summary Stats
  const totalTenants = pagination.total || tenants.length;
  const activeCount = tenants.filter((t) => t.status === 'ACTIVE').length;
  const suspendedCount = tenants.filter((t) => t.status === 'SUSPENDED').length;
  const totalUsersAcrossTenants = tenants.reduce((acc, t) => acc + (t.usersCount || 0), 0);

  // Handlers
  const handleOpenCreate = () => {
    setEditingTenant(null);
    setFormData({ name: '', slug: '', type: 'COMPANY' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tenant: any) => {
    setEditingTenant(tenant);
    setFormData({
      name: tenant.name || '',
      slug: tenant.slug || '',
      type: tenant.type || 'COMPANY',
    });
    setIsModalOpen(true);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!editingTenant) {
      const derivedSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      setFormData({ ...formData, name: val, slug: derivedSlug });
    } else {
      setFormData({ ...formData, name: val });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingTenant) {
      await updateTenantMutation.mutateAsync({
        id: editingTenant.id,
        data: { name: formData.name, slug: formData.slug, type: formData.type },
      });
    } else {
      await createTenantMutation.mutateAsync(formData);
    }
    setIsModalOpen(false);
  };

  const handleToggleStatus = async (tenant: any) => {
    const newStatus = tenant.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const isSuspending = newStatus === 'SUSPENDED';

    const ok = await confirm({
      title: isSuspending ? `Suspend Tenant: ${tenant.name}?` : `Reactivate Tenant: ${tenant.name}?`,
      description: isSuspending
        ? `Suspending this tenant will temporarily restrict all users under ${tenant.name} from signing in or calling API endpoints.`
        : `Reactivating this tenant will restore system access for all registered users under ${tenant.name}.`,
      confirmText: isSuspending ? 'Suspend Tenant' : 'Reactivate Tenant',
      danger: isSuspending,
    });

    if (ok) {
      await updateStatusMutation.mutateAsync({ id: tenant.id, status: newStatus });
    }
  };

  const handleDelete = async (tenant: any) => {
    const ok = await confirm({
      title: `Delete Tenant: ${tenant.name}?`,
      description: `Are you sure you want to permanently delete ${tenant.name}? This action is IRREVERSIBLE and will delete all associated organization profiles and tenant settings.`,
      confirmText: 'Delete Permanently',
      danger: true,
    });

    if (ok) {
      await deleteTenantMutation.mutateAsync(tenant.id);
    }
  };

  // RBAC Protection Check
  const isSuperAdmin = hasRole(RoleEnum.SUPER_ADMIN) || hasRole('OWNER');

  if (!isSuperAdmin) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto border border-red-100">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Access Restricted</h2>
        <p className="text-sm text-stone-500 max-w-md mx-auto">
          Tenant & Organization Management is reserved exclusively for Platform Super Admins and Platform Owners.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8 pb-24">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full border border-indigo-200 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
          Super Admin Organization Console
        </span>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl font-semibold text-sm transition-all shadow-sm hover:shadow-md flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create New Tenant
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Total Tenants</p>
            <p className="text-2xl font-bold text-stone-900">{totalTenants}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center border border-green-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Active Tenants</p>
            <p className="text-2xl font-bold text-stone-900">{activeCount}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Suspended</p>
            <p className="text-2xl font-bold text-stone-900">{suspendedCount}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Registered Users</p>
            <p className="text-2xl font-bold text-stone-900">{totalUsersAcrossTenants}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tenant name or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="COMPANY">Company</option>
            <option value="GOVERNMENT">Government</option>
            <option value="NGO">NGO</option>
            <option value="COOPERATIVE">Cooperative</option>
            <option value="PLATFORM">Platform</option>
          </select>
        </div>
      </div>

      {/* Tenants Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-stone-500 flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            <p className="text-sm font-medium">Loading organization tenants...</p>
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center text-stone-500 space-y-3">
            <Building2 className="w-10 h-10 text-stone-300 mx-auto" />
            <p className="text-base font-semibold text-stone-800">No tenants found</p>
            <p className="text-xs text-stone-400">Try clearing search filters or create a new organization tenant.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-stone-50/80 border-b border-stone-200 text-stone-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-5">Organization</th>
                  <th className="py-3.5 px-4">Slug Identifier</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Users</th>
                  <th className="py-3.5 px-4">Created Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60 font-medium">
                {tenants.map((tenant) => {
                  const isSuspended = tenant.status === 'SUSPENDED';
                  const typeColors: Record<string, string> = {
                    COMPANY: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                    GOVERNMENT: 'bg-blue-50 text-blue-800 border-blue-200',
                    NGO: 'bg-purple-50 text-purple-800 border-purple-200',
                    COOPERATIVE: 'bg-amber-50 text-amber-800 border-amber-200',
                    PLATFORM: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                  };

                  return (
                    <tr key={tenant.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-stone-700 text-sm">
                            {tenant.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-stone-900 block">{tenant.name}</span>
                            <span className="text-xs text-stone-400 font-mono">ID: {tenant.id.substring(0, 8)}...</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-mono text-xs text-stone-700">
                        <span className="px-2 py-1 bg-stone-100 rounded-md border border-stone-200">
                          {tenant.slug}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${typeColors[tenant.type] || 'bg-stone-100 text-stone-700 border-stone-200'}`}>
                          {tenant.type}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isSuspended
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isSuspended ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                          {tenant.status}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200">
                          <Users className="w-3.5 h-3.5 text-stone-500" />
                          {tenant.usersCount || 0}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-xs text-stone-500">
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(tenant)}
                            title="Edit Tenant"
                            className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-600 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(tenant)}
                            title={isSuspended ? 'Reactivate Tenant' : 'Suspend Tenant'}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSuspended
                                ? 'hover:bg-emerald-50 text-emerald-600'
                                : 'hover:bg-amber-50 text-amber-600'
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(tenant)}
                            title="Delete Tenant"
                            className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-stone-200 flex items-center justify-between bg-stone-50/50">
            <span className="text-xs text-stone-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 bg-white border border-stone-200 rounded-lg text-stone-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 bg-white border border-stone-200 rounded-lg text-stone-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Tenant Slide-Over Side Panel */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop for closing */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/30"
              onClick={() => setIsModalOpen(false)}
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 border-l border-stone-200"
            >
              {/* Header */}
              <div className="p-6 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900 text-base">
                      {editingTenant ? 'Edit Tenant Organization' : 'Create Tenant Organization'}
                    </h3>
                    <p className="text-xs text-stone-500">Configure organization slug and instance parameters.</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-stone-400 hover:text-stone-600 rounded-xl hover:bg-stone-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AgriCorp West Africa"
                      value={formData.name}
                      onChange={handleNameChange}
                      className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Slug Identifier *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. agricorp-west"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-stone-400 mt-1">Unique header identifier used in API calls (`x-tenant`).</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Organization Type *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none cursor-pointer"
                    >
                      <option value="COMPANY">Company / Enterprise</option>
                      <option value="GOVERNMENT">Government Agency</option>
                      <option value="NGO">NGO / Non-Profit</option>
                      <option value="COOPERATIVE">Farmers Cooperative</option>
                      <option value="PLATFORM">Platform Host</option>
                    </select>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-6 mt-auto flex items-center justify-end gap-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-sm rounded-xl transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={createTenantMutation.isPending || updateTenantMutation.isPending}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-2 disabled:opacity-50"
                  >
                    {(createTenantMutation.isPending || updateTenantMutation.isPending) && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    {editingTenant ? 'Save Changes' : 'Create Tenant'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
