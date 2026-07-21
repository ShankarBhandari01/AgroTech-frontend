import { useSession } from "@/components/providers/SessionProvider";
import { PermissionDTO } from "@/types";

export enum RoleEnum {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  EXTENSION_AGENT = "EXTENSION_AGENT",
  EXTENSION_WORKER = "EXTENSION_WORKER",
  FARMER = "FARMER",
}

export function useRBAC() {
  const { user, isLoading, isAuthenticated } = useSession();

  const hasRole = (requiredRoles: RoleEnum | RoleEnum[] | string | string[]): boolean => {
    if (!isAuthenticated || !user) return false;
    
    const rolesArray = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    if (rolesArray.length === 0) return true;

    const userRoles = new Set(
      (user.roles || []).map((r: any) => {
        if (typeof r === "string") return r.toUpperCase();
        return r.role?.name?.toUpperCase() || "";
      })
    );    
    // Super admin overrides
    if (userRoles.has(RoleEnum.SUPER_ADMIN)) {
      return true;
    }

    return rolesArray.some((role) => userRoles.has(role.toUpperCase()));
  };

  /**
   * Checks if the user has a specific module/action permission.
   * Super Admins always return true.
   * Supports wildcard actions, e.g., resource:manage grants resource:read.
   * 
   * @param resource The module/resource name (e.g. 'alert', 'user')
   * @param action The action name (e.g. 'read', 'write', 'delete')
   */
  const hasPermission = (resource: string, action: string): boolean => {
    if (!isAuthenticated || !user) return false;

    // Super Admin Override
    const userRoles = new Set(
      (user.roles || []).map((r: any) => {
        if (typeof r === "string") return r.toUpperCase();
        return r.role?.name?.toUpperCase() || "";
      })
    );
    if (userRoles.has(RoleEnum.SUPER_ADMIN)) {
      return true;
    }

    // Extract all permissions from user's roles
    const userPermissions = new Set<string>();
    
    (user.roles || []).forEach((userRole: any) => {
      const roleObj = typeof userRole === "string" ? undefined : userRole.role;
      if (roleObj && Array.isArray(roleObj.rolePermissions)) {
        roleObj.rolePermissions.forEach((rp: any) => {
          // In Drizzle, junction tables return the nested object under the relation name (e.g. rp.permission)
          const permission = rp.permission || rp; 
          if (permission && permission.name) {
            userPermissions.add(permission.name.toLowerCase());
          }
        });
      }
    });

    const targetPermission = `${resource}:${action}`.toLowerCase();
    const managePermission = `${resource}:manage`.toLowerCase();
    const wildcardPermission = `*:*`; // Future proofing

    if (
      userPermissions.has(targetPermission) || 
      userPermissions.has(managePermission) ||
      userPermissions.has(wildcardPermission)
    ) {
      return true;
    }

    return false;
  };

  return {
    hasRole,
    hasPermission,
    isLoading,
    isAuthenticated,
  };
}
