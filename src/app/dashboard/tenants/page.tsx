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
import { useRBAC } from '@/lib/core/useRBAC';

export default function TenantsManagementPage() {
  const { isPlatformOwner } = useRBAC();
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
    // Contact details. email becomes the Reply-To on mail sent to this organisation's staff — it is
    // never the sender, which must stay on the platform's own authenticated mailbox.
    email: '',
    location: '',
  });

  // Queries & Mutations
  const { data: tenantsResponse, isLoading, isError } = useTenantsManageQuery(
    statusFilter,
    typeFilter,
    page,
    limit,
    search
  );

  // Counted with its own query rather than from the current page: the pending queue is the reason
  // to open this screen, and a count derived from `tenants` would only ever reflect page 1.
  const { data: pendingResponse } = useTenantsManageQuery('PENDING', 'all', 1, 1);
  const pendingCount = pendingResponse?.pagination?.total ?? 0;

  const createTenantMutation = useCreateTenantMutation();
  const updateTenantMutation = useUpdateTenantMutation();
  const updateStatusMutation = useUpdateTenantStatusMutation();
  const deleteTenantMutation = useDeleteTenantMutation();

  const tenants = tenantsResponse?.data || [];
  const pagination = tenantsResponse?.pagination || { total: 0, totalPages: 1 };

  // Calculate Summary Stats
  const totalTenants = pagination.total || tenants.length;
  const activeCount = tenants.filter((t) => t.status === 'ACTIVE').length;
  const totalUsersAcrossTenants = tenants.reduce((acc, t) => acc + (t.usersCount || 0), 0);

  // Handlers
  const handleOpenCreate = () => {
    setEditingTenant(null);
    setFormData({ name: '', slug: '', type: 'COMPANY', email: '', location: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tenant: any) => {
    setEditingTenant(tenant);
    setFormData({
      name: tenant.name || '',
      slug: tenant.slug || '',
      type: tenant.type || 'COMPANY',
      email: tenant.email || '',
      location: tenant.location || '',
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
        data: {
          name: formData.name, slug: formData.slug, type: formData.type,
          email: formData.email, location: formData.location,
        },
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

  // Approval of a self-registered organisation. Sign-up creates the tenant PENDING and the backend
  // refuses login to any tenant that is not ACTIVE, so this is the switch that actually lets an
  // organisation in — hence the explicit confirm on both branches rather than a bare button.
  const handleApprove = async (tenant: any) => {
    const ok = await confirm({
      title: `Approve ${tenant.name}?`,
      description: `${tenant.name} registered themselves and is waiting for approval. Approving activates the organisation and lets its owner sign in for the first time.`,
      confirmText: 'Approve Organisation',
    });
    if (ok) await updateStatusMutation.mutateAsync({ id: tenant.id, status: 'ACTIVE' });
  };

  const handleReject = async (tenant: any) => {
    const ok = await confirm({
      title: `Reject ${tenant.name}?`,
      // Rejected, not deleted: the record stays so the same organisation cannot quietly re-register
      // and so the decision is auditable. Deletion is a separate, deliberate action.
      description: `${tenant.name} will be refused access and its owner will not be able to sign in. The organisation is kept on record and can be approved later.`,
      confirmText: 'Reject Organisation',
      danger: true,
    });
    if (ok) await updateStatusMutation.mutateAsync({ id: tenant.id, status: 'REJECTED' });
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

  // RBAC Protection Check — platform operator only. This used to be hasRole(SUPER_ADMIN|OWNER),
  // which every organisation's own owner satisfies, so each of them saw the whole estate. The
  // backend now refuses them too (Authz.PLATFORM_OWNER); this just avoids showing a screen that
  // would only 403.
  if (!isPlatformOwner()) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto border border-red-100">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-content">Access Restricted</h2>
        <p className="text-sm text-muted max-w-md mx-auto">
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
          className="px-4 py-2.5 bg-primary hover:bg-primary active:bg-emerald-800 text-white rounded-xl font-semibold text-sm transition-all shadow-sm hover:shadow-md flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create New Tenant
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center border border-primary/20">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Total Tenants</p>
            <p className="text-2xl font-bold text-content">{totalTenants}</p>
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center border border-green-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Active Tenants</p>
            <p className="text-2xl font-bold text-content">{activeCount}</p>
          </div>
        </div>

        {/* The pending queue, and a shortcut into it — this is the one card that represents work
            waiting on the platform owner rather than a statistic. */}
        <button
          type="button"
          onClick={() => { setStatusFilter('PENDING'); setPage(1); }}
          aria-label={`Filter to ${pendingCount} organisation${pendingCount === 1 ? '' : 's'} awaiting approval`}
          className={`bg-surface p-5 rounded-2xl border shadow-sm flex items-center gap-4 text-left transition-colors hover:bg-subtle/50 ${
            pendingCount > 0 ? 'border-blue-300' : 'border-line'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Awaiting Approval</p>
            <p className="text-2xl font-bold text-content">{pendingCount}</p>
          </div>
        </button>

        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider">Registered Users</p>
            <p className="text-2xl font-bold text-content">{totalUsersAcrossTenants}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-surface p-4 rounded-2xl border border-line shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tenant name or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-subtle border border-line rounded-xl text-sm font-medium focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 bg-subtle border border-line rounded-xl text-xs font-semibold text-content focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="PENDING">Pending approval</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="REJECTED">Rejected</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 bg-subtle border border-line rounded-xl text-xs font-semibold text-content focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer"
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
      <div className="bg-surface rounded-2xl border border-line shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-muted flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Loading organization tenants...</p>
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center text-muted space-y-3">
            <Building2 className="w-10 h-10 text-faint mx-auto" />
            <p className="text-base font-semibold text-content">No tenants found</p>
            <p className="text-xs text-faint">Try clearing search filters or create a new organization tenant.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-subtle/80 border-b border-line text-muted text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-5">Organization</th>
                  <th className="py-3.5 px-4">Slug Identifier</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Users</th>
                  <th className="py-3.5 px-4">Created Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60 font-medium">
                {tenants.map((tenant) => {
                  const isSuspended = tenant.status === 'SUSPENDED';
                  const isPending = tenant.status === 'PENDING';
                  const statusStyles: Record<string, { pill: string; dot: string }> = {
                    ACTIVE: { pill: 'bg-primary-soft text-primary-strong border-primary/25', dot: 'bg-emerald-500' },
                    PENDING: { pill: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
                    SUSPENDED: { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
                    REJECTED: { pill: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
                  };
                  const statusStyle = statusStyles[tenant.status] ?? statusStyles.ACTIVE;
                  const typeColors: Record<string, string> = {
                    COMPANY: 'bg-primary-soft text-primary-strong border-primary/25',
                    GOVERNMENT: 'bg-blue-50 text-blue-800 border-blue-200',
                    NGO: 'bg-purple-50 text-purple-800 border-purple-200',
                    COOPERATIVE: 'bg-amber-50 text-amber-800 border-amber-200',
                    PLATFORM: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                  };

                  return (
                    <tr key={tenant.id} className="hover:bg-subtle/50 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-subtle border border-line flex items-center justify-center font-bold text-content text-sm">
                            {tenant.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-content block">{tenant.name}</span>
                            <span className="text-xs text-faint font-mono">ID: {tenant.id.substring(0, 8)}...</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-mono text-xs text-content">
                        <span className="px-2 py-1 bg-subtle rounded-md border border-line">
                          {tenant.slug}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${typeColors[tenant.type] || 'bg-subtle text-content border-line'}`}>
                          {tenant.type}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusStyle.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {isPending ? 'PENDING APPROVAL' : tenant.status}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-content bg-subtle px-2.5 py-1 rounded-lg border border-line">
                          <Users className="w-3.5 h-3.5 text-muted" />
                          {tenant.usersCount || 0}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-xs text-muted">
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* A pending organisation has never been let in, so the decision it needs is
                              approve/reject — not the suspend toggle, which only makes sense for one
                              that is already active. Labelled buttons rather than icons: this is the
                              one action here that grants a stranger access to the platform. */}
                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleApprove(tenant)}
                                disabled={updateStatusMutation.isPending}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-primary-soft text-primary-strong border border-primary/25 hover:bg-primary hover:text-white transition-colors disabled:opacity-50 flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(tenant)}
                                disabled={updateStatusMutation.isPending}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50 flex items-center gap-1.5"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleToggleStatus(tenant)}
                              title={isSuspended ? 'Reactivate Tenant' : 'Suspend Tenant'}
                              className={`p-1.5 rounded-lg transition-colors ${
                                isSuspended
                                  ? 'hover:bg-primary-soft text-primary'
                                  : 'hover:bg-amber-50 text-amber-600'
                              }`}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEdit(tenant)}
                            title="Edit Tenant"
                            className="p-1.5 hover:bg-subtle rounded-lg text-muted transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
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
          <div className="p-4 border-t border-line flex items-center justify-between bg-subtle/50">
            <span className="text-xs text-muted">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 bg-surface border border-line rounded-lg text-muted disabled:opacity-50 disabled:cursor-not-allowed hover:bg-subtle"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 bg-surface border border-line rounded-lg text-muted disabled:opacity-50 disabled:cursor-not-allowed hover:bg-subtle"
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
              className="relative w-full max-w-md bg-surface h-full shadow-2xl flex flex-col z-10 border-l border-line"
            >
              {/* Header */}
              <div className="p-6 border-b border-line flex items-center justify-between bg-subtle/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center border border-primary/20">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-content text-base">
                      {editingTenant ? 'Edit Tenant Organization' : 'Create Tenant Organization'}
                    </h3>
                    <p className="text-xs text-muted">Configure organization slug and instance parameters.</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-faint hover:text-muted rounded-xl hover:bg-subtle transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-1.5">
                      Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AgriCorp West Africa"
                      value={formData.name}
                      onChange={handleNameChange}
                      className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm font-medium focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-1.5">
                      Slug Identifier *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. agricorp-west"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm font-mono focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none"
                    />
                    <p className="text-[11px] text-faint mt-1">Unique header identifier used in API calls (`x-tenant`).</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-1.5">
                      Organization Type *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm font-medium focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none cursor-pointer"
                    >
                      <option value="COMPANY">Company / Enterprise</option>
                      <option value="GOVERNMENT">Government Agency</option>
                      <option value="NGO">NGO / Non-Profit</option>
                      <option value="COOPERATIVE">Farmers Cooperative</option>
                      <option value="PLATFORM">Platform Host</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-1.5">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="info@organisation.com"
                      className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm font-medium text-content placeholder:text-faint focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none"
                    />
                    {/* Reply-To, not the sender: mail can only be sent from a mailbox the platform
                        authenticates as, so this is where replies land rather than who it is from. */}
                    <p className="mt-1.5 text-[11px] text-faint">
                      Replies to messages sent to this organisation&apos;s staff go here.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-1.5">
                      Location
                    </label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Kaduna State, Nigeria"
                      className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm font-medium text-content placeholder:text-faint focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-6 mt-auto flex items-center justify-end gap-3 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 bg-subtle hover:bg-line text-content font-semibold text-sm rounded-xl transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={createTenantMutation.isPending || updateTenantMutation.isPending}
                    className="px-5 py-2.5 bg-primary hover:bg-primary text-white font-semibold text-sm rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-2 disabled:opacity-50"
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
