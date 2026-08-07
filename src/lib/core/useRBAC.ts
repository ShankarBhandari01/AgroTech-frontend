import { useSession } from "@/components/providers/SessionProvider";
import { PermissionDTO, Role } from "@/types";

export enum RoleEnum {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  EXTENSION_AGENT = "EXTENSION_AGENT",
  EXTENSION_WORKER = "EXTENSION_WORKER",
  FARMER = "FARMER",
}

export function useRBAC() {
  const { user, isLoading, isAuthenticated } = useSession();

  const hasRole = (
    requiredRoles: RoleEnum | RoleEnum[] | string | string[],
  ): boolean => {
    if (!isAuthenticated || !user) return false;

    const rolesArray = Array.isArray(requiredRoles)
      ? requiredRoles
      : [requiredRoles];
    if (rolesArray.length === 0) return true;

    const userRoles = new Set(
      (user.roles || []).map((r: Role) => {
        if (typeof r.name === "string") return r.name.toUpperCase();
      }),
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

    // Super Admin Override. GET /auth/me returns roles as [{ name, permissions: [{ name }] }]
    // (see the backend CurrentUserResponse.RoleWithPermissions) — read `r.name` here, the same
    // shape hasRole() reads. The old code looked for `r.role?.name` / string roles, which never
    // matched this shape, so even SUPER_ADMIN failed every permission check.
    const userRoles = new Set(
      (user.roles || []).map((r: any) => {
        if (typeof r === "string") return r.toUpperCase();
        return (r?.name ?? r?.role?.name ?? "").toUpperCase();
      }),
    );
    if (userRoles.has(RoleEnum.SUPER_ADMIN)) {
      return true;
    }

    // Extract all permissions from user's roles. Backend field is `permissions` (each { name }),
    // not Nest's `rolePermissions` — accept either so this survives both shapes.
    const userPermissions = new Set<string>();

    (user.roles || []).forEach((userRole: any) => {
      const perms = userRole?.permissions ?? userRole?.rolePermissions;
      if (Array.isArray(perms)) {
        perms.forEach((rp: PermissionDTO) => {
          const permission = rp || ({} as PermissionDTO);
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

  /**
   * Admin of the PLATFORM tenant — the operator of the whole estate, not an admin of some
   * organisation on it. Managing other organisations (approving sign-ups, suspending, deleting)
   * is theirs alone.
   *
   * A role name is not enough on its own: every tenant seeds its own OWNER, so `hasRole('OWNER')`
   * is true for the owner of any customer organisation. The tenant's TYPE is what separates them,
   * and it comes from GET /auth/me. This mirrors the backend guard exactly (Authz.PLATFORM_OWNER) —
   * it only hides UI that the API would refuse anyway, so a stale or edited client cannot use it
   * to gain anything.
   */
  const isPlatformOwner = (): boolean => {
    if (!isAuthenticated || !user) return false;
    if ((user as any)?.tenant?.type !== "PLATFORM") return false;
    const userRoles = new Set(
      (user.roles || []).map((r: any) =>
        (typeof r === "string" ? r : (r?.name ?? "")).toUpperCase(),
      ),
    );
    return userRoles.has(RoleEnum.SUPER_ADMIN) || userRoles.has("OWNER");
  };

  return {
    hasRole,
    hasPermission,
    isPlatformOwner,
    isLoading,
    isAuthenticated,
  };
}

// Every role a privileged actor may assign/create, in display order.
export const ASSIGNABLE_ROLES = [
  'SUPER_ADMIN', 'ADMIN', 'FARMER', 'EXTENSION_WORKER', 'OFFICE_USER', 'GUEST', 'OWNER',
] as const;

/**
 * The roles the CURRENT user is allowed to create, derived from their permissions:
 *  - an admin (users:manage, or an admin/owner role) can create every role;
 *  - otherwise only the granular ones they hold (today just farmers:create → FARMER).
 * The creation UI uses this to (a) hide roles they can't create and (b) when exactly one is
 * creatable, auto-select it and skip the role-picker entirely. Add granular cases here as new
 * `resource:create` permissions are introduced (e.g. workers:create → EXTENSION_WORKER).
 */
export function useCreatableRoles(): string[] {
  const { hasPermission, hasRole } = useRBAC();
  const isAdmin = hasRole(['SUPER_ADMIN', 'ADMIN', 'OWNER']) || hasPermission('users', 'manage');
  if (isAdmin) return [...ASSIGNABLE_ROLES];

  // Permission-driven (mirrors the backend create-guard): farmers:create → FARMER; users:create →
  // operational staff (Extension Worker, Office User). Privileged roles still need users:manage/admin.
  const roles = new Set<string>();
  if (hasPermission('farmers', 'create')) roles.add('FARMER');
  if (hasPermission('users', 'create')) {
    roles.add('EXTENSION_WORKER');
    roles.add('OFFICE_USER');
  }
  return ASSIGNABLE_ROLES.filter((r) => roles.has(r)); // preserve display order
}
