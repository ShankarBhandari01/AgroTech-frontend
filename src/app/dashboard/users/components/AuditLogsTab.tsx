import React, { useState } from 'react';
import { 
  Activity, 
  Search, 
  Filter, 
  Clock, 
  ShieldAlert, 
  User, 
  Globe, 
  ChevronLeft, 
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';
import { useAuditLogsQuery } from '@/lib/queries/dashboard/dashboard';

export function AuditLogsTab() {
  const [page, setPage] = useState(1);
  const [resourceFilter, setResourceFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const { data: auditData, isLoading } = useAuditLogsQuery({
    page,
    limit: 12,
    resource: resourceFilter || undefined,
    action: actionFilter || undefined,
  });

  const logs = auditData?.data || [];
  const pagination = auditData?.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 };

  const getActionBadgeColor = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes('LOGIN') || act.includes('SUCCESS') || act.includes('APPROVE')) {
      return 'bg-primary-soft text-primary-strong border-primary/25';
    }
    if (act.includes('DELETE') || act.includes('REJECT') || act.includes('FAILURE')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    if (act.includes('UPDATE') || act.includes('ROLE')) {
      return 'bg-subtle text-content border-line';
    }
    return 'bg-subtle text-muted border-line';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-6 rounded-2xl border border-line shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-content tracking-tight flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            System Audit & Activity Logs
          </h2>
          <p className="text-sm text-muted mt-1">
            Real-time security log history, user actions, IP addresses, and feature engagement metrics.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 h-4 w-4 text-faint" />
            <select
              value={resourceFilter}
              onChange={(e) => {
                setResourceFilter(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-8 py-2 bg-subtle border border-line rounded-xl text-sm font-medium text-content focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-surface transition-all cursor-pointer"
            >
              <option value="">All Resources</option>
              <option value="auth">Authentication</option>
              <option value="users">Users</option>
              <option value="roles">Roles</option>
              <option value="farmers">Farmers</option>
              <option value="settings">Settings</option>
            </select>
          </div>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-subtle border border-line rounded-xl text-sm font-medium text-content focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-surface transition-all cursor-pointer"
          >
            <option value="">All Actions</option>
            <option value="USER_LOGIN">User Login</option>
            <option value="FARMER_APPROVED">Farmer Approved</option>
            <option value="FARMER_REJECTED">Farmer Rejected</option>
            <option value="USER_UPDATED">User Updated</option>
            <option value="ROLE_ASSIGNED">Role Assigned</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-surface rounded-2xl border border-line shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center flex flex-col items-center justify-center text-faint">
            <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
            <p className="text-sm font-medium">Loading audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-faint flex flex-col items-center">
            <ShieldAlert className="h-10 w-10 text-faint mb-3" />
            <p className="text-base font-semibold text-muted">No activity logs recorded</p>
            <p className="text-xs text-faint mt-1">Activities and system events will appear here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle/80 text-muted uppercase tracking-wider text-[11px] font-semibold border-b border-line">
                  <th className="py-3.5 px-6">User / Actor</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Resource</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">IP & Device</th>
                  <th className="py-3.5 px-6 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {logs.map((log: any) => {
                  const userName = log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System / Guest';
                  const userEmail = log.user?.email || 'N/A';
                  const initials = log.user ? `${log.user.firstName?.[0] || ''}${log.user.lastName?.[0] || ''}`.toUpperCase() : 'SYS';

                  return (
                    <tr key={log.id} className="hover:bg-subtle/60 transition-colors group">
                      {/* User Column */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-subtle text-content font-bold flex items-center justify-center text-xs border border-line/80 shadow-sm shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-content text-sm truncate">{userName}</p>
                            <p className="text-xs text-muted truncate">{userEmail}</p>
                          </div>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${getActionBadgeColor(log.action)}`}>
                          {log.action.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Resource */}
                      <td className="py-4 px-4 font-medium text-content capitalize">
                        {log.resource}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        {log.status === 'SUCCESS' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-strong bg-primary-soft px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            <XCircle className="h-3.5 w-3.5" /> Failed
                          </span>
                        )}
                      </td>

                      {/* IP & Device */}
                      <td className="py-4 px-4 text-xs text-muted">
                        <div className="flex items-center gap-1.5 font-mono">
                          <Globe className="h-3.5 w-3.5 text-faint" />
                          {log.ipAddress || '127.0.0.1'}
                        </div>
                      </td>

                      {/* Timestamp */}
                      <td className="py-4 px-6 text-right text-xs text-muted font-medium">
                        <div className="flex items-center justify-end gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-faint" />
                          {new Date(log.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 bg-subtle/50 border-t border-line flex items-center justify-between">
            <span className="text-xs text-muted">
              Showing Page <span className="font-semibold text-content">{pagination.page}</span> of{' '}
              <span className="font-semibold text-content">{pagination.totalPages}</span> ({pagination.total} total logs)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 bg-surface border border-line rounded-xl text-muted hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="p-2 bg-surface border border-line rounded-xl text-muted hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
