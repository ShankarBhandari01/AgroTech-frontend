import React, { useState } from 'react';
import { 
  Activity, 
  Filter, 
  Clock, 
  ShieldAlert, 
  Globe, 
  ChevronLeft, 
  ChevronRight,
  Loader2
} from 'lucide-react';
import { useAuditLogsQuery } from '@/lib/queries/dashboard/dashboard';
import { describeActivity, type ActivityTone, type UserActivity } from '@/lib/activity/describe-activity';

/** Mirrors AuditLogActor on the backend: who performed the action, resolved once per page. */
interface AuditLogActor {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

/**
 * These are the values `action_type` and `entity_type` actually hold. The previous lists offered
 * "User Login" and "Users" and were compared for equality against the HTTP verb and the full
 * request path, so selecting anything emptied the table.
 *
 * Labels are what a person would say; values are what the column stores.
 */
const ACTION_OPTIONS = [
  { value: '', label: 'All actions' },
  { value: 'LOGIN', label: 'Signed in' },
  { value: 'LOGOUT', label: 'Signed out' },
  { value: 'CREATE', label: 'Created' },
  { value: 'UPDATE', label: 'Updated' },
  { value: 'DELETE', label: 'Deleted' },
  { value: 'APPROVE', label: 'Approved' },
  { value: 'REJECT', label: 'Rejected' },
  { value: 'VIEW', label: 'Viewed' },
  { value: 'STATUS_CHANGE', label: 'Status changed' },
  { value: 'PASSWORD_RESET', label: 'Password reset' },
  { value: 'GRANT', label: 'Permission granted' },
  { value: 'REVOKE', label: 'Permission revoked' },
];

const ENTITY_OPTIONS = [
  { value: '', label: 'Everything' },
  { value: 'auth', label: 'Sign-ins' },
  { value: 'user', label: 'Users' },
  { value: 'farmer', label: 'Farmers' },
  { value: 'role', label: 'Roles' },
  { value: 'permission', label: 'Permissions' },
  { value: 'intervention', label: 'Interventions' },
  { value: 'region', label: 'Regions' },
  { value: 'specialty', label: 'Specialties' },
  { value: 'tenant', label: 'Organisations' },
];

/** Consequence, matching the profile timeline. Tokens only — raw amber has no dark-mode value. */
const TONE_DOT: Record<ActivityTone, string> = {
  positive: 'bg-success',
  negative: 'bg-critical',
  notable: 'bg-muted',
  quiet: 'bg-line',
};

export function AuditLogsTab() {
  const [page, setPage] = useState(1);
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const { data: auditData, isLoading } = useAuditLogsQuery({
    page,
    limit: 12,
    entityType: entityFilter || undefined,
    actionType: actionFilter || undefined,
  });

  const logs = auditData?.data || [];
  const pagination = auditData?.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 };

  /**
   * Consequence, not category — the same four steps the profile timeline uses, from the same
   * describeActivity call, so the two audit surfaces cannot end up describing one event differently.
   *
   * The previous version substring-matched an HTTP verb (`action.includes('APPROVE')` against a
   * column holding "POST") and painted failures in raw `amber-50`/`amber-700`, which are literal
   * Tailwind colours rather than theme tokens and so stayed pale-on-pale in dark mode.
   */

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
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-8 py-2 bg-subtle border border-line rounded-xl text-sm font-medium text-content focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-surface transition-all cursor-pointer"
            >
              {ENTITY_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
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
            {ACTION_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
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
                  <th className="py-3.5 px-6">Who</th>
                  <th className="py-3.5 px-4">What happened</th>
                  <th className="py-3.5 px-4">Where from</th>
                  <th className="py-3.5 px-6 text-right">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {logs.map((log: UserActivity & { user?: AuditLogActor | null }) => {
                  const { sentence, tone, changes, provenance } = describeActivity(log);
                  const userName = log.user ? `${log.user.firstName ?? ''} ${log.user.lastName ?? ''}`.trim() : '';
                  const initials = userName
                    ? userName.split(' ').filter(Boolean).map((p: string) => p[0]).join('').slice(0, 2).toUpperCase()
                    : 'SYS';

                  return (
                    <tr key={log.id} className="hover:bg-subtle/60 transition-colors align-top">
                      {/* Who */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-subtle text-content font-bold flex items-center justify-center text-xs border border-line/80 shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-content text-sm truncate">{userName || 'System'}</p>
                            <p className="text-xs text-muted truncate">{log.user?.email || 'Not attributed'}</p>
                          </div>
                        </div>
                      </td>

                      {/* What happened — the sentence, with the diff beneath it. Action, resource
                          and status used to be three separate columns showing an HTTP verb, a raw
                          request path and a badge; all three are inside this sentence now. */}
                      <td className="py-4 px-4">
                        <div className="flex items-baseline gap-2">
                          <span aria-hidden className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${TONE_DOT[tone]}`} />
                          <span className="font-medium text-content">{sentence}</span>
                        </div>
                        {changes.length > 0 && (
                          <dl className="mt-1.5 space-y-0.5 pl-3.5">
                            {changes.map((change) => (
                              <div key={change.field} className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
                                <dt className="text-faint">{change.field}</dt>
                                <dd className="flex items-baseline gap-1.5 font-mono">
                                  <span className="text-muted">{change.from}</span>
                                  <span aria-label="changed to" className="text-faint">&rarr;</span>
                                  <span className="font-medium text-content">{change.to}</span>
                                </dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </td>

                      {/* Where from */}
                      <td className="py-4 px-4 text-xs text-muted">
                        {provenance ? (
                          <div className="flex items-start gap-1.5">
                            <Globe className="h-3.5 w-3.5 text-faint shrink-0 mt-0.5" />
                            <span>{provenance}</span>
                          </div>
                        ) : (
                          <span className="text-faint">Not recorded</span>
                        )}
                      </td>

                      {/* When */}
                      <td className="py-4 px-6 text-right text-xs text-muted font-medium whitespace-nowrap">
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
