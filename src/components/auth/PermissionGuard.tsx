"use client";

import React from "react";
import { useRBAC } from "@/lib/core/useRBAC";

interface PermissionGuardProps {
  resource: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * A wrapper component that conditionally renders its children
 * based on whether the current user has the specified module/action permission.
 */
export function PermissionGuard({
  resource,
  action,
  children,
  fallback = null,
}: PermissionGuardProps) {
  const { hasPermission, isLoading } = useRBAC();

  if (isLoading) {
    return null; // Or a subtle skeleton if preferred
  }

  if (!hasPermission(resource, action)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
