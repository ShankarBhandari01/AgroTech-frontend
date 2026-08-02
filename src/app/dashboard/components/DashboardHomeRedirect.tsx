'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRBAC } from '@/lib/core/useRBAC';

/**
 * The dashboard home is an ADMIN/SUPER_ADMIN analytics overview — every section is RoleGuard-gated,
 * so a non-admin (e.g. an extension worker with only farmers:read) lands on a blank page. Bounce
 * such users to their real workspace: User Management, which auto-lands them on the Farmers & Risk tab.
 * Admins render the dashboard normally (this component no-ops for them).
 */
export default function DashboardHomeRedirect() {
  const router = useRouter();
  const { hasRole, hasPermission, isLoading, isAuthenticated } = useRBAC();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    if (hasRole(['ADMIN', 'SUPER_ADMIN', 'OWNER'])) return; // admins see the overview
    // Non-admins who can reach the User Management hub go straight to it.
    if (
      hasPermission('users', 'read') ||
      hasPermission('farmers', 'read') ||
      hasPermission('roles', 'read')
    ) {
      router.replace('/dashboard/users');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated]);

  return null;
}
