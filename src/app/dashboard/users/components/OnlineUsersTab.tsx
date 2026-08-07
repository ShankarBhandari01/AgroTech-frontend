'use client';

import React from 'react';
import { Radio, Monitor, Clock } from 'lucide-react';
import { useOnlineUserDetailsQuery } from '@/lib/queries/dashboard/dashboard';

/**
 * Who is connected right now. "Now" is real here: presence lives in Redis under a 90s TTL that the
 * open WebSocket refreshes every 30s, so a closed laptop drops off within ~90s rather than lingering
 * for the rest of the day. Rows come from the tenant-scoped /admin-dashboard/online/users.
 */
function relativeTime(iso?: string | null): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

// "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ... Chrome/150 ..." is unreadable in a table
// cell; the browser and platform are the only parts an admin acts on.
function shortDevice(ua?: string | null): string {
  if (!ua) return 'Unknown device';
  const browser =
    /Edg\//.test(ua) ? 'Edge' :
    /OPR\//.test(ua) ? 'Opera' :
    /Chrome\//.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' :
    /Firefox\//.test(ua) ? 'Firefox' : 'Browser';
  const platform =
    /Windows/.test(ua) ? 'Windows' :
    /Macintosh|Mac OS/.test(ua) ? 'macOS' :
    /Android/.test(ua) ? 'Android' :
    /iPhone|iPad/.test(ua) ? 'iOS' :
    /Linux/.test(ua) ? 'Linux' : '';
  return platform ? `${browser} · ${platform}` : browser;
}

export function OnlineUsersTab() {
  const { data: users = [], isLoading, isError } = useOnlineUserDetailsQuery();

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-content flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-500" /> Online Now
          </h2>
          <p className="text-xs text-muted mt-1">
            Live WebSocket connections. Users drop off within ~90 seconds of disconnecting.
          </p>
        </div>
        {/* The count changes as people connect and disconnect without any user action, so it is
            announced politely rather than silently mutating for anyone not watching the screen. */}
        <span
          role="status"
          aria-live="polite"
          className="text-sm font-semibold tabular-nums text-content bg-subtle border border-line rounded-lg px-3 py-1.5"
        >
          {isLoading ? '—' : users.length} online
        </span>
      </div>

      {isError ? (
        <div className="p-8 text-center text-sm text-critical">Could not load online users.</div>
      ) : isLoading ? (
        <div className="p-8 text-center text-sm text-muted">Loading…</div>
      ) : users.length === 0 ? (
        <div className="p-12 text-center">
          <Radio className="w-8 h-8 mx-auto text-faint mb-3" />
          <p className="text-sm font-medium text-muted">Nobody is connected right now.</p>
          <p className="text-xs text-faint mt-1">Presence requires an open realtime connection.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="min-w-full">
            <caption className="sr-only">
              Users with a live realtime connection, refreshed every 15 seconds.
            </caption>
            <thead className="bg-subtle text-left text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="py-3.5 px-6">User</th>
                <th scope="col" className="py-3.5 px-4">Roles</th>
                <th scope="col" className="py-3.5 px-4">Device</th>
                <th scope="col" className="py-3.5 px-4">IP</th>
                <th scope="col" className="py-3.5 px-6 text-right">Last active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {users.map((u: any) => (
                <tr key={u.userId} className="hover:bg-subtle/60 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {/* aria-hidden on the dot itself with the state in text: a colour alone
                          conveys nothing to a screen reader. motion-reduce drops the ping for
                          users who ask for less animation. */}
                      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                        <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                      </span>
                      <span className="sr-only">Online.</span>
                      <div className="leading-tight">
                        <div className="font-medium text-content">{u.firstName} {u.lastName}</div>
                        <div className="text-xs text-muted">{u.email || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1">
                      {(u.roles ?? []).length === 0
                        ? <span className="text-xs text-faint">—</span>
                        : u.roles.map((r: string) => (
                            <span key={r} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-subtle border border-line text-muted">{r}</span>
                          ))}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <Monitor className="w-3.5 h-3.5 shrink-0" />
                      {shortDevice(u.userAgent)}
                      {u.deviceCount > 1 && (
                        <span className="text-[11px] text-faint">({u.deviceCount} tabs)</span>
                      )}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-xs font-mono text-muted">{u.ipAddress || '—'}</td>
                  <td className="py-4 px-6 text-right text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />{relativeTime(u.lastActiveAt)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
