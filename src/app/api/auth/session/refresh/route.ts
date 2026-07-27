import { NextResponse } from "next/server";
import { createSession, deleteSession } from "@/lib/session";

const BACKEND_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL_DEMO!;
const TENANT_ID = process.env.NEXT_PUBLIC_TENANT!;

function extractRefreshToken(setCookieHeader: string | null): string {
  if (!setCookieHeader) return "";
  const match = setCookieHeader.match(/refreshToken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

/**
 * Previously, this route read the SHARED httpOnly session cookie to decide whose token to
 * refresh — meaning tab A refreshing could silently pick up tab B's session if tab B (a
 * different user, same browser) had logged in more recently, since the cookie is one value per
 * browser, not per tab. It was also calling the backend's /auth/refresh with the refresh token
 * in the JSON body, which the real Kotlin endpoint ignores entirely — it reads a `refreshToken`
 * cookie formatted as "<userId>.<rawToken>" (see AuthController.kt), so this call could never
 * actually have succeeded against the real backend.
 *
 * Fixed: the client now sends ITS OWN tab-specific refresh token (read from sessionStorage) in
 * the request body. This route reconstructs the cookie the backend actually expects and calls it
 * directly (bypassing the shared-nothing HttpClient abstraction, which has no way to set an
 * arbitrary Cookie header) — so refresh is both per-tab-correct AND actually functional.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const refreshTokenToUse: string | undefined = body?.refreshToken;

    // No fallback to the shared cookie session here, on purpose. This used to fall back to
    // `getSession()`'s cookie-backed refresh token whenever the caller didn't supply its own —
    // which sounds like a harmless compatibility shim, but the cookie is one value per browser,
    // not per tab. If tab A's sessionStorage is ever empty when this fires (storage cleared, a
    // race before login finishes, a bug), tab A would silently receive and then *store* whatever
    // OTHER user's session happened to be in that shared cookie — not just see stale data, but
    // actually take over that user's live tokens going forward. A tab with no token of its own
    // has no session; the correct behavior is to fail closed, not borrow someone else's.
    if (!refreshTokenToUse) {
      return NextResponse.json(
        { success: false, message: "No refresh token available" },
        { status: 401 },
      );
    }

    const backendResponse = await fetch(`${BACKEND_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Tenant": TENANT_ID,
        Cookie: `refreshToken=${refreshTokenToUse}`,
      },
    });

    if (!backendResponse.ok) {
      await deleteSession();
      return NextResponse.json(
        { success: false, message: "Failed to refresh token" },
        { status: 401 },
      );
    }

    const data = await backendResponse.json();
    const newAccessToken = data?.data?.token;
    if (!newAccessToken) {
      await deleteSession();
      return NextResponse.json(
        { success: false, message: "Invalid server response" },
        { status: 401 },
      );
    }

    // The rotated refresh token: prefer the new Set-Cookie the backend just issued; fall back to
    // reusing the presented one if the backend didn't rotate it for some reason.
    const newRefreshToken =
      extractRefreshToken(backendResponse.headers.get("set-cookie")) || (refreshTokenToUse as string);

    // Dual-write, same reasoning as the login route — see its comment.
    await createSession(newAccessToken, newRefreshToken);

    return NextResponse.json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("Refresh API Error:", error);
    await deleteSession();
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
