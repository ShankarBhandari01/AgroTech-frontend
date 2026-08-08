'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { getAuthRepository } from '@/lib/services';

// /activate must be here: the whole point of an invite link is that the recipient has no session
// yet. Without it the guard bounced them to /login, where they have no password to sign in with —
// the activation page was unreachable by exactly the people it exists for.
const publicRoutes = ['/', '/login', '/register', '/activate'];

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const isPublic = publicRoutes.includes(pathname);

  const {
    data: user,
    isLoading,
    isError,
  } = useCurrentUser({
    enabled: !isPublic,
    retry: false,
  });

  useEffect(() => {
    if (isPublic) return;

    if (!isLoading && (isError || !user)) {
      if (typeof window !== "undefined") {
        window.location.href = "/login?clear=1";
      } else {
        router.replace('/login');
      }
    }
  }, [isLoading, isError, user, isPublic, router]);

  // Safety net: never let the "Authenticating…" screen hang indefinitely. If the `me` query is
  // still loading after 15s — e.g. a returning user whose token refresh is stuck against a
  // slow/unreachable backend — tear down the stale session and go to /login instead of spinning
  // forever. Normal auth (me + a refresh) resolves in well under this, so it won't false-fire.
  useEffect(() => {
    if (isPublic || !isLoading) return;
    const timer = setTimeout(() => {
      if (typeof window !== "undefined") {
        getAuthRepository().clearTokens();
        window.dispatchEvent(new Event("auth:logout"));
        window.location.href = "/login?clear=1";
      }
    }, 15000);
    return () => clearTimeout(timer);
  }, [isLoading, isPublic]);

  // Realtime presence / notifications connection.
  //
  // Keyed on a STABLE boolean (isAuthed), not the `user` object. TanStack Query hands back a new
  // `user` object reference on every background refetch / window refocus, so a `[user]` dependency
  // re-ran this effect constantly — each run tore the socket down (cleanup `disconnect()`) and
  // reopened it, which is exactly the "connected → disconnected" churn seen in the console. With a
  // boolean dep the effect runs once when auth becomes true and tears down only on logout (isAuthed
  // → false), so one stable connection lives for the whole session. Disconnect on explicit logout
  // is handled in useLogoutMutation, not here, so navigating between pages never drops the socket.
  const isAuthed = !!user;
  useEffect(() => {
    if (!isAuthed) return;

    let cancelled = false;
    import('@/lib/services').then(({ getAuthRepository, socketService }) => {
      if (cancelled) return;
      const token = getAuthRepository().getToken();
      if (token) socketService.connect(token, "/notifications");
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