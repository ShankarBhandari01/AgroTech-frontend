'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle2, AlertTriangle, Info, ShieldAlert, X, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useNotificationsQuery,
  useUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useDismissNotificationMutation,
} from '@/lib/queries/notifications/notifications';
import { queryKeys } from '@/lib/queries/query-keys';
import { NotificationItem, NotificationSeverity } from '@/types';

const ICONS: Record<NotificationSeverity, React.ReactNode> = {
  critical: <ShieldAlert className="w-5 h-5 text-red-500" />,
  warning: <AlertTriangle className="w-5 h-5 text-orange-500" />,
  success: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
  info: <Info className="w-5 h-5 text-blue-500" />,
};

/** Server timestamps are ISO strings; this is the only place that turns one into "5m ago". */
function relativeTime(iso: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString();
}

export default function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  // The badge is always live; the list is only fetched while the panel is open, so a closed bell
  // costs one small COUNT rather than a page of rows on every dashboard load.
  const { data: unreadCount = 0 } = useUnreadCountQuery();
  const { data: page, isLoading } = useNotificationsQuery({ limit: 10 }, { enabled: isOpen });
  const notifications = page?.data ?? [];

  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();
  const dismiss = useDismissNotificationMutation();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // The socket says only "something changed" — it carries no inbox row, and trying to reconstruct
  // one from a prediction payload is how the old mock-shaped state drifted from the server. So a
  // message just invalidates, and the server answers with the truth.
  useEffect(() => {
    let cancelled = false;
    let detach = () => {};

    import('@/lib/services').then(({ socketService }) => {
      if (cancelled) return;
      socketService.connect();
      const refresh = () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
      };
      const events = ['HIGH_RISK_FARMER_DETECTED', 'FARMER_PENDING_REVIEW'];
      events.forEach((e) => socketService.on(e, refresh));
      detach = () => events.forEach((e) => socketService.off(e, refresh));
    });

    return () => {
      cancelled = true;
      detach();
    };
  }, [queryClient]);

  const openNotification = (n: NotificationItem) => {
    if (!n.read) markRead.mutate(n.id);
    setIsOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className={`relative p-2 rounded-lg transition-colors ${isOpen ? 'bg-subtle text-content' : 'text-muted hover:bg-subtle'}`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-surface" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface rounded-xl shadow-2xl border border-line overflow-hidden z-50 origin-top-right"
          >
            <div className="p-4 border-b border-line flex items-center justify-between bg-subtle/50">
              <h3 className="font-semibold text-content flex items-center gap-2">
                Notifications
                {unreadCount > 0 && (
                  <span className="bg-line text-content py-0.5 px-2 rounded-full text-xs">{unreadCount} new</span>
                )}
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllRead.mutate()}
                  disabled={markAllRead.isPending}
                  className="text-xs text-primary hover:text-primary-strong font-medium transition-colors disabled:opacity-50"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {isLoading ? (
                <div className="p-8 flex justify-center text-muted">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-muted">
                  <div className="w-12 h-12 bg-subtle rounded-full flex items-center justify-center mx-auto mb-3">
                    <Bell className="w-5 h-5 text-faint" />
                  </div>
                  <p className="text-sm">You&apos;re all caught up!</p>
                </div>
              ) : (
                <AnimatePresence>
                  {notifications.map((notif) => (
                    <motion.div
                      key={notif.id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className={`relative p-4 border-b border-line hover:bg-subtle transition-colors group cursor-pointer ${notif.read ? 'opacity-70' : 'bg-blue-50/20'}`}
                      onClick={() => openNotification(notif)}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-0.5">{ICONS[notif.severity] ?? ICONS.info}</div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm text-content ${notif.read ? 'font-medium' : 'font-semibold'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-muted mt-0.5 line-clamp-2">{notif.body}</p>
                          <p className="text-[10px] text-faint mt-1 font-medium">{relativeTime(notif.createdAt)}</p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dismiss.mutate(notif.id);
                          }}
                          aria-label="Dismiss notification"
                          className="opacity-0 group-hover:opacity-100 p-1 text-faint hover:text-red-500 transition-all absolute top-2 right-2 rounded-md hover:bg-surface shadow-sm"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {!notif.read && (
                        <div className="absolute top-1/2 -translate-y-1/2 left-1.5 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            <div className="p-2 border-t border-line bg-subtle/50 text-center">
              <Link
                href="/dashboard/notifications"
                onClick={() => setIsOpen(false)}
                className="block text-xs text-muted hover:text-content font-medium p-2 w-full transition-colors"
              >
                View all notifications
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
