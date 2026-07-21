import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const secretKey = process.env.SESSION_SECRET || 'fallback-secret-for-development-only-do-not-use-in-production';
const encodedKey = new TextEncoder().encode(secretKey);

const SESSION_COOKIE = 'session';
const CHUNK_MARKER_PREFIX = 'chunks:';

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

function deleteSessionCookies(response: NextResponse) {
  const names = [SESSION_COOKIE, 'session_refresh'];
  for (const base of names) {
    response.cookies.delete(base);
    for (let i = 0; i < 20; i += 1) {
      response.cookies.delete(`${base}.${i}`);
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
    deleteSessionCookies(response);
    return response;
  }

  const sessionToken = readChunkedCookie(
    SESSION_COOKIE,
    (name) => request.cookies.get(name)?.value,
  );
  let hasValidSession = false;

  if (sessionToken) {
    try {
      await jwtVerify(sessionToken, encodedKey, {
        algorithms: ["HS256"],
      });
      hasValidSession = true;
    } catch {
      // Invalid or expired session
      hasValidSession = false;
    }
  }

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
      return NextResponse.redirect(
        new URL(`/login?from=${encodeURIComponent(from)}`, request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register', '/'],
};
