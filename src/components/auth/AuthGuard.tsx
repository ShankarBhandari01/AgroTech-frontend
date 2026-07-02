'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuthRepository } from '@/lib/services';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const authRepo = getAuthRepository();
    const token = authRepo.getToken();

    const publicRoutes = ['/', '/login', '/register'];

    const isPublic = publicRoutes.includes(pathname);

    if (!token && !isPublic) {
      router.replace('/login');
      return;
    }

    /* if (token && isPublic) {
      router.replace('/dashboard');
      return;
    } */

    setIsChecking(false);
  }, [pathname, router]);

  if (isChecking) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-stone-500">Checking authentication...</p>
      </div>
    );
  }

  return <>{children}</>;
}