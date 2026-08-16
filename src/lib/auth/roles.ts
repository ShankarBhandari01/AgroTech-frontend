/**
 * Role extraction from the backend access token our session wraps.
 *
 * Pure, dependency-free and runtime-agnostic on purpose: the Edge middleware (src/proxy.ts) and
 * Node server components both need it, and the middleware cannot import anything marked
 * "server-only".
 *
 * The token is signed by the backend with a key we don't hold, so this only DECODES it. Nothing
 * here is a security decision on its own — the backend re-checks every request. It exists so the
 * server can avoid rendering (and fetching for) a page the user has no business seeing.
 */

export const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "OWNER"];

/**
 * ponytail: returns null when no recognised claim is present, and callers then allow the request.
 * Failing closed on an unrecognised claim shape would lock every user out the moment the backend
 * renamed a claim. Tighten once the claim name is pinned against the real token.
 */
export function rolesFromAccessToken(accessToken: unknown): Set<string> | null {
  if (typeof accessToken !== "string") return null;
  const segment = accessToken.split(".")[1];
  if (!segment) return null;

  let claims: any;
  try {
    const json = atob(segment.replace(/-/g, "+").replace(/_/g, "/"));
    claims = JSON.parse(json);
  } catch {
    return null;
  }

  const raw =
    claims?.roles ?? claims?.authorities ?? claims?.realm_access?.roles ?? claims?.scope;
  const list: unknown[] =
    typeof raw === "string" ? raw.split(/[\s,]+/) : Array.isArray(raw) ? raw : [];
  if (list.length === 0) return null;

  const roles = new Set<string>();
  for (const entry of list) {
    const name =
      typeof entry === "string" ? entry : (entry as any)?.name ?? (entry as any)?.authority;
    if (typeof name === "string" && name) {
      // Spring hands these out as ROLE_ADMIN; the app talks in ADMIN.
      roles.add(name.replace(/^ROLE_/, "").toUpperCase());
    }
  }
  return roles.size > 0 ? roles : null;
}

/** True unless we positively know the user lacks every one of `allowed` (see the note above). */
export function rolesAllow(roles: Set<string> | null, allowed: string[]): boolean {
  if (!roles) return true;
  return allowed.some((r) => roles.has(r));
}
