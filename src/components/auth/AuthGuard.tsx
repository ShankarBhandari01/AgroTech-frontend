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

  if (!isPublic && isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-stone-500">Checking authentication...</p>
      </div>
    );
  }

  return <>{children}</>;
}