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

  // Presence Tracking Logic
  useEffect(() => {
    if (user) {
      import('@/lib/services').then(({ getAuthRepository }) => {
        const token = getAuthRepository().getToken();
        if (token) {
          import('@/lib/services').then(({ socketService }) => {
            socketService.connect(token, "/");
          });
        }
      });
    }

    return () => {
      import('@/lib/services').then(({ socketService }) => {
        socketService.disconnect();
      });
    };
  }, [user]);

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