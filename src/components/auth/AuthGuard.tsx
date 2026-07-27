'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useCurrentUser } from '@/lib/queries/login/auth';

const publicRoutes = ['/', '/login', '/register'];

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

    if (!isLoading && isError) {
      router.replace('/login');
    }
  }, [isLoading, isError, isPublic, router]);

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
      <div className="flex flex-col items-center justify-center min-h-screen bg-stone-50">
        <div className="w-10 h-10 border-4 border-stone-200 border-t-emerald-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-stone-500 font-medium">Authenticating...</p>
      </div>
    );
  }

  return <>{children}</>;
}