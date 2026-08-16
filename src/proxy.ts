import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { rolesAllow, rolesFromAccessToken } from '@/lib/auth/roles';

// Mirrors src/lib/session.ts — a missing secret in production is fatal rather than silently
// falling back to a string that is committed to this repo (and would let anyone mint a session).
function getKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET is not set — refusing to verify sessions.');
    }
    return new TextEncoder().encode('dev-only-insecure-session-secret');
  }
  return new TextEncoder().encode(secret);
}

const SESSION_COOKIE = 'session';
const CHUNK_MARKER_PREFIX = 'chunks:';

/**
 * Route prefixes that only privileged roles may even load. This is defence in depth, not the
 * enforcement point — the backend's @PreAuthorize is — but without it any authenticated user could
 * load these pages and have the server render (and fetch for) them before a client-side RoleGuard
 * got a say.
 */
const ROLE_GATED_PREFIXES: { prefix: string; roles: string[] }[] = [
  { prefix: '/dashboard/admin', roles: ['ADMIN', 'SUPER_ADMIN', 'OWNER'] },
  { prefix: '/dashboard/tenants', roles: ['SUPER_ADMIN', 'OWNER'] },
  { prefix: '/dashboard/settings', roles: ['ADMIN', 'SUPER_ADMIN', 'OWNER'] },
];


// Reassemble a possibly-chunked cookie value. Mirrors src/lib/cookie-chunks.ts
// but kept inline because middleware runs on the Edge runtime and cannot import
// "server-only" modules.
function readChunkedCookie(
  baseName: string,
  getCookie: (name: string) => string | undefined,
): string | undefined {
  const base = getCookie(baseName);
  if (!base) return undefined;

  if (!base.startsWith(CHUNK_MARKER_PREFIX)) {
    return base; // Legacy non-chunked value
  }

  const count = Number.parseInt(base.slice(CHUNK_MARKER_PREFIX.length), 10);
  if (!Number.isFinite(count) || count <= 0) return undefined;

  let value = '';
  for (let i = 0; i < count; i += 1) {
    const part = getCookie(`${baseName}.${i}`);
    if (part === undefined) return undefined;
    value += part;
  }
  return value;
}

/**
 * Expire every session cookie the request actually carried.
 *
 * Driven by the request rather than by probing 20 speculative chunk indices per name, which put 42
 * Set-Cookie headers on a response to delete at most a handful of real cookies.
 */
function deleteSessionCookies(request: NextRequest, response: NextResponse) {
  const bases = [SESSION_COOKIE, 'session_refresh'];
  for (const { name } of request.cookies.getAll()) {
    if (bases.some((base) => name === base || name.startsWith(`${base}.`))) {
      response.cookies.delete(name);
    }
  }
}

export default async function proxy(request: NextRequest) {
  const isAuthPage =
    request.nextUrl.pathname === "/login" ||
    request.nextUrl.pathname === "/register" ||
    request.nextUrl.pathname === "/";

  // Handle force logout
  if (
    request.nextUrl.pathname === "/login" &&
    request.nextUrl.searchParams.get("clear") === "1"
  ) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    deleteSessionCookies(request, response);
    return response;
  }

  const sessionToken = readChunkedCookie(
    SESSION_COOKIE,
    (name) => request.cookies.get(name)?.value,
  );
  let hasValidSession = false;
  let roles: Set<string> | null = null;

  if (sessionToken) {
    try {
      const { payload } = await jwtVerify(sessionToken, getKey(), {
        algorithms: ["HS256"],
      });
      hasValidSession = true;
      roles = rolesFromAccessToken((payload as any)?.accessToken);
    } catch {
      // Invalid or expired session
      hasValidSession = false;
    }
  }

  // A cookie that is present but does not verify is dead weight the browser will keep presenting
  // forever: every navigation bounces to /login and every API call fires a doomed token refresh,
  // because nothing ever told the browser to drop it. Clear it on the way past, whatever the
  // outcome of this request. Reachable by ordinary means — a session that outlived its 7-day
  // expiry, or a rotated SESSION_SECRET — not just by tampering.
  const hasStaleCookie = !!sessionToken && !hasValidSession;
  const finish = (response: NextResponse) => {
    if (hasStaleCookie) deleteSessionCookies(request, response);
    return response;
  };

  // Redirect authenticated users away from auth pages
  if (isAuthPage && hasValidSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protect all /dashboard routes
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    if (!hasValidSession) {
      let from = request.nextUrl.pathname;
      if (request.nextUrl.search) {
        from += request.nextUrl.search;
      }
      return finish(NextResponse.redirect(
        new URL(`/login?from=${encodeURIComponent(from)}`, request.url),
      ));
    }

    // Authenticated is not authorized. Without this, any signed-in user could load the admin-only
    // screens and the server would render them — fetching their data — before any client-side
    // guard had a chance to hide anything.
    const gate = ROLE_GATED_PREFIXES.find((g) =>
      request.nextUrl.pathname.startsWith(g.prefix),
    );
    if (gate && !rolesAllow(roles, gate.roles)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return finish(NextResponse.next());
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register', '/'],
};
