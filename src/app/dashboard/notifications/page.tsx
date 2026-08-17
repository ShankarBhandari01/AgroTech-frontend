'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCircle2, AlertTriangle, Info, ShieldAlert, X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useNotificationsQuery,
  useUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useDismissNotificationMutation,
} from '@/lib/queries/notifications/notifications';
import { NotificationItem, NotificationSeverity } from '@/types';

const PAGE_SIZE = 20;

const ICONS: Record<NotificationSeverity, React.ReactNode> = {
  critical: <ShieldAlert className="w-5 h-5 text-red-500" />,
  warning: <AlertTriangle className="w-5 h-5 text-orange-500" />,
  success: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
  info: <Info className="w-5 h-5 text-blue-500" />,
};

const SEVERITY_LABEL: Record<NotificationSeverity, string> = {
  critical: 'bg-red-50 text-red-700 border-red-200/60',
  warning: 'bg-orange-50 text-orange-700 border-orange-200/60',
  success: 'bg-primary-soft text-primary-strong border-primary/25',
  info: 'bg-blue-50 text-blue-700 border-blue-200/60',
};

export default function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const router = useRouter();

  const { data, isLoading, isFetching } = useNotificationsQuery({ unreadOnly, page, limit: PAGE_SIZE });
  const { data: unreadCount = 0 } = useUnreadCountQuery();
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();
  const dismiss = useDismissNotificationMutation();

  const notifications = data?.data ?? [];
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const open = (n: NotificationItem) => {
    if (!n.read) markRead.mutate(n.id);
    if (n.link) router.push(n.link);
  };

  // Changing the filter must reset paging: staying on page 4 of "all" while switching to
  // "unread only" lands on an empty page that looks like an empty inbox.
  const setFilter = (next: boolean) => {
    setUnreadOnly(next);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-subtle space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface p-4 rounded-2xl border border-line shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary-soft text-primary-strong rounded-xl">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-content tracking-tight">Notifications</h1>
            <p className="text-xs text-faint mt-0.5">
              {unreadCount > 0 ? `${unreadCount} unread` : 'Nothing unread'} · {total} total
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-line overflow-hidden">
            <button
              onClick={() => setFilter(false)}
              className={`px-3 py-2 text-xs font-semibold transition-colors ${!unreadOnly ? 'bg-primary-soft text-primary-strong' : 'bg-surface text-muted hover:text-content'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter(true)}
              className={`px-3 py-2 text-xs font-semibold transition-colors ${unreadOnly ? 'bg-primary-soft text-primary-strong' : 'bg-surface text-muted hover:text-content'}`}
            >
              Unread
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="whitespace-nowrap rounded-xl bg-subtle px-3 py-2 text-xs font-semibold text-muted transition-colors hover:bg-line hover:text-content disabled:opacity-50"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-line shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center text-muted">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-muted">
            <div className="w-12 h-12 bg-subtle rounded-full flex items-center justify-center mx-auto mb-3">
              <Bell className="w-5 h-5 text-faint" />
            </div>
            <p className="text-sm">{unreadOnly ? 'Nothing unread.' : 'No notifications yet.'}</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((n) => (
              <li
                key={n.id}
                onClick={() => open(n)}
                className={`group relative flex gap-3 p-4 sm:p-5 transition-colors hover:bg-subtle/60 ${n.link ? 'cursor-pointer' : ''} ${n.read ? '' : 'bg-blue-50/20'}`}
              >
                <div className="flex-shrink-0 mt-0.5">{ICONS[n.severity] ?? ICONS.info}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-sm text-content ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</p>
                    <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border ${SEVERITY_LABEL[n.severity] ?? SEVERITY_LABEL.info}`}>
                      {n.severity}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">{n.body}</p>
                  <p className="text-[10px] text-faint mt-1.5 font-mono">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    dismiss.mutate(n.id);
                  }}
                  aria-label="Dismiss notification"
                  className="opacity-0 group-hover:opacity-100 self-start p-1.5 text-faint hover:text-red-500 transition-all rounded-md hover:bg-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-line p-3 bg-subtle/40">
            <span className="text-xs text-muted font-medium">
              Page {page} of {lastPage}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isFetching}
                className="flex items-center gap-1 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-semibold text-muted disabled:opacity-40 hover:text-content transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page >= lastPage || isFetching}
                className="flex items-center gap-1 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-semibold text-muted disabled:opacity-40 hover:text-content transition-colors"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
