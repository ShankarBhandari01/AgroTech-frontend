import { useSession } from "@/components/providers/SessionProvider";

export enum RoleEnum {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  EXTENSION_AGENT = "EXTENSION_AGENT",
  FARMER = "FARMER",
}

export function useRBAC() {
  const { user, isLoading, isAuthenticated } = useSession();

  const hasRole = (requiredRoles: RoleEnum | RoleEnum[]): boolean => {
    if (!isAuthenticated || !user) return false;
    
    const rolesArray = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    if (rolesArray.length === 0) return true;

    const userRoles = new Set((user.roles || []).map((r: any) => r.role?.name?.toUpperCase() || ""));
    
    // Super admin overrides
    if (userRoles.has(RoleEnum.SUPER_ADMIN)) {
      return true;
    }

    return rolesArray.some((role) => userRoles.has(role.toUpperCase()));
  };

  return {
    hasRole,
    isLoading,
    isAuthenticated,
  };
}
