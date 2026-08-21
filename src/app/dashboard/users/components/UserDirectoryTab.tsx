import React from 'react';
import { Users, UserCheck, UserX, Activity, Search, Plus, Edit2, Trash2, ShieldOff, PowerOff, CheckCircle2, XCircle, Loader2, AlertTriangle, ArrowDownWideNarrow, Sprout, ShieldCheck, Briefcase, Clock, ShieldAlert, ClipboardList } from 'lucide-react';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { useRBAC } from '@/lib/core/useRBAC';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { resolveMediaSrc } from '@/lib/services/dashboard-api.service';

// Dark-safe icon tints for the stat cards. The card shell itself is fully tokenized.
const STAT_TONES: Record<string, string> = {
  info: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  danger: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400',
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
  primary: 'bg-primary-soft text-primary',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  teal: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
  warning: 'bg-warning-soft text-warning',
};

// Compact horizontal stat card for the focused extension-worker view — smaller footprint, icon-left,
// still a filter shortcut via `onClick`/`active`. Keeps the worker's directory calm and scannable.
function CompactStatCard({ title, value, icon: Icon, tone = 'info', onClick, active = false }: any) {
  const clickable = typeof onClick === 'function';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!clickable}
      aria-pressed={clickable ? active : undefined}
      className={`flex items-center gap-3 rounded-xl border bg-surface px-4 py-3 text-left shadow-sm transition-all ${active ? 'border-primary ring-2 ring-primary/25' : 'border-line'} ${clickable ? 'cursor-pointer hover:border-line-strong hover:shadow-md active:scale-[0.99]' : 'cursor-default'}`}
    >
      <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${STAT_TONES[tone] ?? STAT_TONES.info}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold leading-none text-content tabular-nums">{value}</span>
        <span className="mt-1 block truncate text-xs font-medium text-muted">{title}</span>
      </span>
    </button>
  );
}

// Compact vulnerability-score badge, coloured by severity (0-100). Semantic tokens keep it dark-aware.
function RiskBadge({ score }: { score: number }) {
  const s = Math.round(score || 0);
  const tone = s >= 70
    ? 'bg-critical-soft text-critical border-critical/25'
    : s >= 40
    ? 'bg-warning-soft text-warning border-warning/25'
    : 'bg-success-soft text-success border-success/25';
  return <span className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-bold tabular-nums ${tone}`}>{s}</span>;
}

// Memoized row: with the parent's row callbacks stabilized via useCallback, typing in the search box
// (which re-renders the tab) no longer re-renders every row — only rows whose own data actually changed.
// `typeView` (from the type filter) drives an optional type-aware column: farmer risk/plots or worker
// region/caseload — so the single directory shows what the ranked-farmers / worker-directory views did.
const UserRow = React.memo(function UserRow({
  user, hasActiveSession, isOnline, typeView, canEditRow, currentUserId,
  handleOpenProfile, handleOpenUserModal, handleToggleStatus, handleRevokeSession, handleDeleteUser,
  prefetchUserDetail,
}: any) {
  const isSelfRow = !!currentUserId && user.id === currentUserId;
  const isPlatformAdminRow = (user.roles ?? []).some(
    (r: any) => (typeof r === 'string' ? r : r.role?.name || r.name) === 'SUPER_ADMIN',
  );
  return (
    <tr
      className="hover:bg-subtle/60 transition-colors group cursor-pointer"
      onClick={() => handleOpenProfile(user)}
      onMouseEnter={() => prefetchUserDetail?.(user.id)}
    >
      <td className="whitespace-nowrap py-4 pl-6 pr-3">
        <div className="flex items-center">
          <div className="relative h-10 w-10 flex-shrink-0">
            {resolveMediaSrc(user.profilePicture) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveMediaSrc(user.profilePicture)} alt="" className="h-10 w-10 rounded-full object-cover border border-line" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary-strong font-semibold border border-primary/20">
                {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
              </div>
            )}
            {(hasActiveSession(user.id) || isOnline(user.id)) && (
              <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-surface ${isOnline(user.id) ? 'bg-emerald-500' : 'bg-faint'}`} />
            )}
          </div>
          <div className="ml-4">
            <div className="font-medium text-content">{user.firstName} {user.lastName}</div>
            {user.referenceNo && (
              <div className="text-primary-strong text-xs font-mono tracking-tight mt-0.5">{user.referenceNo}</div>
            )}
            <div className="text-muted text-xs mt-0.5">Joined {new Date(user.createdAt).toLocaleDateString()}</div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-4">
        <div className="text-content text-sm">{user.email}</div>
        <div className="text-muted text-xs mt-0.5">{user.phone}</div>
      </td>
      {typeView === 'FARMER' && (
        <td className="whitespace-nowrap px-3 py-4">
          {user.farmerSummary ? (
            <div className="flex items-center gap-2.5">
              <RiskBadge score={user.farmerSummary.riskScore} />
              <div className="text-xs leading-tight">
                <div className="text-content font-medium">{user.farmerSummary.lga || 'No plot LGA'}</div>
                <div className="text-muted">{user.farmerSummary.farmCount} plot{user.farmerSummary.farmCount === 1 ? '' : 's'}</div>
              </div>
            </div>
          ) : <span className="text-xs text-faint">—</span>}
        </td>
      )}
      {typeView === 'EXTENSION_WORKER' && (
        <td className="whitespace-nowrap px-3 py-4">
          {user.workerSummary ? (
            <div className="text-xs leading-tight">
              <div className="text-content font-medium">{user.workerSummary.regionName || 'Unassigned'}</div>
              <div className="text-muted mt-0.5">
                <span className="tabular-nums font-semibold text-content">{user.workerSummary.activeCases}</span> active · {(user.workerSummary.specialties ?? []).slice(0, 2).join(', ') || 'No specialties'}
              </div>
            </div>
          ) : <span className="text-xs text-faint">—</span>}
        </td>
      )}
      <td className="px-3 py-4">
        <div className="flex flex-wrap gap-1.5">
          {(user.roles ?? []).map((r: any, i: number) => {
            const roleName = typeof r === 'string' ? r : (r?.role?.name ?? r?.name);
            if (!roleName) return null;
            return (
              <span key={r?.roleId ?? r?.id ?? roleName ?? i} className="inline-flex items-center rounded-md bg-subtle px-2 py-1 text-xs font-medium text-muted border border-line">
                {roleName}
              </span>
            );
          })}
          {(!user.roles || user.roles.length === 0) && (
            <span className="text-xs text-faint">—</span>
          )}
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-4">
        <div className="flex flex-col items-start gap-1.5">
          {/* Account status */}
          <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${user.status === "active" ? "bg-success-soft text-success border-success/25" : "bg-critical-soft text-critical border-critical/25"}`}>
            {user.status === "active" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
          </span>
          {/* Verification status (farmers only) */}
          {user.farmerSummary?.verificationStatus && (() => {
            const vs = String(user.farmerSummary.verificationStatus).toUpperCase();
            const tone = vs === 'APPROVED' ? 'bg-success-soft text-success border-success/25'
              : vs === 'REJECTED' ? 'bg-critical-soft text-critical border-critical/25'
              : 'bg-warning-soft text-warning border-warning/25';
            return (
              <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${tone}`}>
                <ShieldCheck className="h-3.5 w-3.5" /> {vs.charAt(0) + vs.slice(1).toLowerCase()}
              </span>
            );
          })()}
        </div>
      </td>
      <td className="relative whitespace-nowrap py-4 pl-3 pr-6 text-right text-sm font-medium">
        <div className="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
          {canEditRow && (
            <button title="Edit user" onClick={(e) => { e.stopPropagation(); handleOpenUserModal(user); }} className="p-1.5 rounded-lg text-faint hover:text-primary hover:bg-subtle transition-colors"><Edit2 className="h-4 w-4" /></button>
          )}
          <PermissionGuard resource="users" action="manage">
            <button title={user.status === "active" ? "Disable user" : "Enable user"} onClick={(e) => { e.stopPropagation(); handleToggleStatus(user.id, user.status); }} className={`p-1.5 rounded-lg hover:bg-subtle transition-colors ${user.status === "active" ? "text-faint hover:text-critical" : "text-faint hover:text-primary"}`}><ShieldOff className="h-4 w-4" /></button>
            {/* Same guards the server enforces: never offer self-revoke (it would log you out on
                the spot) or deletion of yourself / a platform super admin. */}
            {hasActiveSession(user.id) && !isSelfRow && <button title="Revoke session" onClick={(e) => { e.stopPropagation(); handleRevokeSession(user.id); }} className="p-1.5 rounded-lg text-faint hover:text-warning hover:bg-subtle transition-colors"><PowerOff className="h-4 w-4" /></button>}
            {!isSelfRow && !isPlatformAdminRow && (
              <button title="Delete user" onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id); }} className="p-1.5 rounded-lg text-faint hover:text-critical hover:bg-subtle transition-colors"><Trash2 className="h-4 w-4" /></button>
            )}
          </PermissionGuard>
        </div>
      </td>
    </tr>
  );
});

export function UserDirectoryTab({
  users, isLoadingUsers, pagination, activeSessionsCount, activeUsersCount, disabledUsersCount,
  searchTerm, setSearchTerm, statusFilter, setStatusFilter, roleFilter, setRoleFilter,
  sortByRisk, setSortByRisk, highRiskOnly, setHighRiskOnly, pendingOnly, setPendingOnly, page, setPage, limit,
  handleOpenUserModal, handleOpenProfile, handleToggleStatus, handleRevokeSession, handleDeleteUser,
  hasActiveSession, isOnline, prefetchUserDetail, directoryPrivileged = true, stats,
  workerPendingCount = 0, workerTotalCount = 0,
  draftCount = 0, onOpenDrafts,
}: any) {
  // Filtering to a single people-type turns on that type's inline column (farmer risk/plots or
  // worker region/caseload). Any other filter keeps the plain identity columns.
  const typeView: 'FARMER' | 'EXTENSION_WORKER' | null =
    roleFilter === 'FARMER' || roleFilter === 'EXTENSION_WORKER' ? roleFilter : null;
  const colCount = typeView ? 6 : 5;

  // Create action: users:create → "Add User" (full type picker, which already includes Farmer), so a
  // user with BOTH permissions sees this ONE superset button — not two. Only a farmers:create-only
  // user (e.g. an extension worker) falls through to "Register Farmer". No permission → no button.
  const { hasPermission } = useRBAC();
  const createLabel = hasPermission('users', 'create')
    ? 'Add User'
    : hasPermission('farmers', 'create')
    ? 'Register Farmer'
    : null;
  // Edit is available to admins (users:update) and to farmers:update holders (extension workers) — who
  // the backend scopes to their own registered farmers. Disable/Delete stay admin-only (users:manage).
  const canEditRow = hasPermission('users', 'update') || hasPermission('farmers', 'update');
  // Used per row to hide self-destructive actions (revoke own session, delete own account).
  const { data: currentUser } = useCurrentUser();
  const currentUserId = (currentUser as any)?.userId ?? (currentUser as any)?.id;

  return (
    <div className="animate-fade-in">
      {/* Header action: admins (users:create) get "Add User" (full type picker); a farmers:create-only
          user (e.g. an extension worker) gets "Register Farmer" — the composer auto-presets FARMER. */}
      {createLabel && (
        <div className="flex justify-end items-center gap-2 mb-6">
          {/* Only shown when there is something to come back to — an always-visible "Drafts (0)"
              is a permanent reminder of nothing. */}
          {draftCount > 0 && onOpenDrafts && (
            <button
              onClick={onOpenDrafts}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-content hover:bg-subtle transition-colors active:scale-95"
            >
              <ClipboardList className="h-4 w-4 text-primary" />
              Drafts
              <span className="rounded-full bg-primary-soft text-primary-strong text-[10px] font-bold px-1.5 py-0.5">
                {draftCount}
              </span>
            </button>
          )}
          <button
            onClick={() => handleOpenUserModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg shadow-sm hover:bg-primary-strong focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-app transition-colors active:scale-95"
          >
            <Plus className="h-4 w-4" />
            {createLabel}
          </button>
        </div>
      )}

      {/* Stats cards — one compact design everywhere. For privileged viewers each card is a filter
          shortcut (Farmers → farmers, Disabled → disabled, Pending Review → the review queue); the
          extension-worker view is a focused two-card summary of their own farmers. */}
      {stats ? (() => {
        const noRole = !roleFilter || roleFilter === 'all';
        const setRole = (r: string) => { setPendingOnly?.(false); setStatusFilter?.('all'); setRoleFilter?.(r); setPage?.(1); };
        const setStatus = (s: string) => { setPendingOnly?.(false); setStatusFilter?.(s); setPage?.(1); };
        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            <CompactStatCard title="Total Users" value={stats.total} icon={Users} tone="info"
              active={noRole && statusFilter === 'all' && !pendingOnly}
              onClick={() => { setPendingOnly?.(false); setStatusFilter?.('all'); setRoleFilter?.('all'); setPage?.(1); }} />
            <CompactStatCard title="Active" value={stats.active} icon={UserCheck} tone="success"
              active={statusFilter === 'active' && !pendingOnly} onClick={() => setStatus('active')} />
            <CompactStatCard title="Disabled" value={stats.disabled} icon={UserX} tone="danger"
              active={statusFilter === 'disabled' && !pendingOnly} onClick={() => setStatus('disabled')} />
            <CompactStatCard title="Farmers" value={stats.byRole?.FARMER ?? 0} icon={Sprout} tone="primary"
              active={roleFilter === 'FARMER' && !pendingOnly} onClick={() => setRole('FARMER')} />
            <CompactStatCard title="Extension Workers" value={stats.byRole?.EXTENSION_WORKER ?? 0} icon={Users} tone="teal"
              active={roleFilter === 'EXTENSION_WORKER' && !pendingOnly} onClick={() => setRole('EXTENSION_WORKER')} />
            <CompactStatCard title="Office Users" value={stats.byRole?.OFFICE_USER ?? 0} icon={Briefcase} tone="indigo"
              active={roleFilter === 'OFFICE_USER' && !pendingOnly} onClick={() => setRole('OFFICE_USER')} />
            {stats.pendingReview > 0 && (
              <CompactStatCard title="Pending Review" value={stats.pendingReview} icon={ShieldAlert} tone="warning"
                active={!!pendingOnly}
                onClick={() => { setRoleFilter?.('FARMER'); setStatusFilter?.('all'); setPendingOnly?.(true); setPage?.(1); }} />
            )}
            <CompactStatCard title="Active Sessions" value={activeSessionsCount} icon={Activity} tone="amber" />
          </div>
        );
      })() : !directoryPrivileged ? (
        // Extension worker (farmer-locked): a focused two-card summary of THEIR farmers — no tenant-wide
        // stats, no Active Sessions. "Pending review" jumps straight to their review queue.
        <div className="grid grid-cols-2 gap-3 mb-8 sm:max-w-lg">
          <CompactStatCard
            title="Registered farmers" value={workerTotalCount} icon={Sprout} tone="primary"
            active={!pendingOnly}
            onClick={() => { setPendingOnly?.(false); setStatusFilter?.('all'); setPage?.(1); }}
          />
          <CompactStatCard
            title="Pending review" value={workerPendingCount} icon={ShieldAlert} tone="warning"
            active={!!pendingOnly}
            onClick={() => { setStatusFilter?.('all'); setPendingOnly?.(true); setPage?.(1); }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <CompactStatCard title="Total Users" value={pagination.total} icon={Users} tone="info" />
          <CompactStatCard title="Active Users" value={activeUsersCount} icon={UserCheck} tone="success" />
          <CompactStatCard title="Disabled Users" value={disabledUsersCount} icon={UserX} tone="danger" />
          <CompactStatCard title="Active Sessions" value={activeSessionsCount} icon={Activity} tone="indigo" />
        </div>
      )}

      {/* Main Content */}
      <div className="bg-surface rounded-xl border border-line shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-5 border-b border-line flex flex-col sm:flex-row justify-between items-center gap-4 bg-subtle/40">
          <div className="relative w-full sm:max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-5 w-5 text-faint" />
            </div>
            <input
              type="text"
              className="block w-full rounded-lg border border-line bg-surface py-2 pl-10 text-content placeholder-faint focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none sm:text-sm"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {/* User type (role) filter — hidden for non-privileged viewers, who are farmer-locked. */}
            {directoryPrivileged ? (
              <select
                value={roleFilter ?? 'all'}
                onChange={(e) => setRoleFilter?.(e.target.value)}
                className="block w-full sm:w-auto rounded-lg border border-line bg-surface py-2 pl-3 pr-10 text-content focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none sm:text-sm"
              >
                <option value="all">All Types</option>
                <option value="FARMER">Farmer</option>
                <option value="EXTENSION_WORKER">Extension Worker</option>
                <option value="OFFICE_USER">Office User</option>
                <option value="ADMIN">Admin</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="OWNER">Owner</option>
                <option value="GUEST">Guest</option>
              </select>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-sm font-medium text-muted">
                <Sprout className="h-4 w-4 text-primary" /> Farmers
              </span>
            )}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full sm:w-auto rounded-lg border border-line bg-surface py-2 pl-3 pr-10 text-content focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none sm:text-sm"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>

            {/* Farmer risk triage — only when viewing farmers (absorbs the old Farmers & Risk tab). */}
            {typeView === 'FARMER' && (
              <>
                <button
                  type="button"
                  onClick={() => setHighRiskOnly?.(!highRiskOnly)}
                  aria-pressed={!!highRiskOnly}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${highRiskOnly ? 'border-critical/40 bg-critical-soft text-critical' : 'border-line bg-surface text-muted hover:text-content hover:border-line-strong'}`}
                >
                  <AlertTriangle className="h-4 w-4" /> High risk
                </button>
                <button
                  type="button"
                  onClick={() => setSortByRisk?.(!sortByRisk)}
                  aria-pressed={!!sortByRisk}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${sortByRisk ? 'border-primary/40 bg-primary-soft text-primary-strong' : 'border-line bg-surface text-muted hover:text-content hover:border-line-strong'}`}
                >
                  <ArrowDownWideNarrow className="h-4 w-4" /> Sort by risk
                </button>
                <button
                  type="button"
                  onClick={() => setPendingOnly?.(!pendingOnly)}
                  aria-pressed={!!pendingOnly}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${pendingOnly ? 'border-warning/40 bg-warning-soft text-warning' : 'border-line bg-surface text-muted hover:text-content hover:border-line-strong'}`}
                >
                  <ShieldCheck className="h-4 w-4" /> Pending review
                </button>
              </>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line">
            <thead className="bg-subtle/60">
              <tr>
                <th className="py-3.5 pl-6 pr-3 text-left text-xs font-semibold text-muted uppercase tracking-wider">User</th>
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Contact</th>
                {typeView === 'FARMER' && <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Risk · Location</th>}
                {typeView === 'EXTENSION_WORKER' && <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Region · Caseload</th>}
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Roles</th>
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
                <th className="relative py-3.5 pl-3 pr-6"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {isLoadingUsers ? (
                <tr><td colSpan={colCount} className="py-12 text-center text-muted"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></td></tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="py-12 text-center">
                    <Users className="mx-auto h-10 w-10 text-faint mb-3" />
                    <h3 className="text-sm font-medium text-content">No users found</h3>
                    <p className="mt-1 text-sm text-muted">Try adjusting your search or filter.</p>
                  </td>
                </tr>
              ) : (
                users.map((user: any) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    typeView={typeView}
                    canEditRow={canEditRow}
                    currentUserId={currentUserId}
                    hasActiveSession={hasActiveSession}
                    isOnline={isOnline}
                    handleOpenProfile={handleOpenProfile}
                    handleOpenUserModal={handleOpenUserModal}
                    handleToggleStatus={handleToggleStatus}
                    handleRevokeSession={handleRevokeSession}
                    handleDeleteUser={handleDeleteUser}
                    prefetchUserDetail={prefetchUserDetail}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-line bg-subtle/40 px-6 py-3">
          <div className="flex flex-1 items-center justify-between">
            <p className="text-sm text-muted">
              Showing <span className="font-medium text-content tabular-nums">{users.length > 0 ? (page - 1) * limit + 1 : 0}</span> to <span className="font-medium text-content tabular-nums">{Math.min(page * limit, pagination.total)}</span> of <span className="font-medium text-content tabular-nums">{pagination.total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p: number) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 text-sm font-medium text-content bg-surface border border-line-strong rounded-lg hover:bg-subtle disabled:opacity-40 disabled:hover:bg-surface transition-colors">Previous</button>
              <button onClick={() => setPage((p: number) => Math.min(pagination.totalPages, p + 1))} disabled={page >= pagination.totalPages} className="px-3 py-1.5 text-sm font-medium text-content bg-surface border border-line-strong rounded-lg hover:bg-subtle disabled:opacity-40 disabled:hover:bg-surface transition-colors">Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
