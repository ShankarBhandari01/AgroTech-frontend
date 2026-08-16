'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession, PUBLIC_ROUTES } from '@/components/providers/SessionProvider';

/**
 * The single redirect authority for auth. Reads the session from SessionProvider (one `me` query
 * for the whole app) rather than running a second copy of it.
 *
 * /activate is public: the whole point of an invite link is that the recipient has no session yet.
 * Without it the guard bounced them to /login, where they have no password to sign in with.
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.includes(pathname);
  const { user, isLoading } = useSession();

  useEffect(() => {
    if (isPublic || isLoading || user) return;
    window.location.href = '/login?clear=1';
  }, [isLoading, user, isPublic]);

  // Safety net: never let the "Authenticating…" screen hang indefinitely. If the `me` query is
  // still loading after 15s — e.g. a returning user whose token refresh is stuck against a
  // slow/unreachable backend — tear down the stale session and go to /login instead of spinning
  // forever. Normal auth (me + a refresh) resolves in well under this, so it won't false-fire.
  useEffect(() => {
    if (isPublic || !isLoading) return;
    const timer = setTimeout(() => {
      window.location.href = '/login?clear=1';
    }, 15000);
    return () => clearTimeout(timer);
  }, [isLoading, isPublic]);

  // Realtime presence / notifications connection.
  //
  // Keyed on a STABLE boolean (isAuthed), not the `user` object. TanStack Query hands back a new
  // `user` object reference on every background refetch / window refocus, so a `[user]` dependency
  // re-ran this effect constantly — each run tore the socket down and reopened it. The socket
  // fetches its own short-lived ticket from /api/auth/ws-token; no token is held here.
  // Disconnect on explicit logout is handled in useLogoutMutation, not here, so navigating between
  // pages never drops the socket.
  const isAuthed = !!user;
  useEffect(() => {
    if (!isAuthed) return;
    let cancelled = false;
    import('@/lib/services').then(({ socketService }) => {
      if (!cancelled) socketService.connect();
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthed]);

  if (!isPublic && isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-subtle">
        <div className="w-10 h-10 border-4 border-line border-t-emerald-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-muted font-medium">Authenticating...</p>
      </div>
    );
  }

  return <>{children}</>;
}
