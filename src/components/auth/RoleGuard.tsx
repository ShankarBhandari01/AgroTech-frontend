"use client";

import React from "react";
import { useRBAC, RoleEnum } from "@/lib/core/useRBAC";

interface RoleGuardProps {
  roles: (RoleEnum | string)[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Gates its children on the user's ROLE — the single authorization model the backend actually
 * enforces for the admin dashboard (DashboardController is annotated
 * `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`, not with fine-grained `resource:action`
 * permissions). The dashboard previously used <PermissionGuard resource="alert|report|crop" …>,
 * but those permission strings are never seeded/granted to the ADMIN role, so every section
 * evaluated to false and the whole page rendered blank for anyone who wasn't SUPER_ADMIN.
 *
 * Fine-grained `resource:action` checks (via <PermissionGuard>) still have their place for
 * resources whose permissions ARE seeded (users/roles/farmers/settings — see the backend
 * PermissionEnum, which uses the same plural `resource:action` convention as the frontend
 * RESOURCES list). Use RoleGuard for role-gated surfaces, PermissionGuard for permission-gated ones
 * — one convention each, no more singular/plural drift.
 */
export function RoleGuard({ roles, children, fallback = null }: RoleGuardProps) {
  const { hasRole, isLoading } = useRBAC();

  if (isLoading) {
    return null;
  }

  if (!hasRole(roles)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
