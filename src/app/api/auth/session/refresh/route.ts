import { NextResponse } from "next/server";
import { createSession, deleteSession, getSession } from "@/lib/session";

const BACKEND_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL_DEMO!;
const TENANT_ID = process.env.NEXT_PUBLIC_TENANT!;

function extractRefreshToken(setCookieHeader: string | null): string {
  if (!setCookieHeader) return "";
  const match = setCookieHeader.match(/refreshToken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

/**
 * The refresh token is read from the httpOnly session cookie only — never from the request body.
 * A client-supplied refresh token means the browser had to be holding one, which is exactly the
 * exposure this route now exists to avoid; and a body-supplied token would let any script on the
 * page mint a fresh access token for an arbitrary session.
 *
 * The backend's /auth/refresh ignores a JSON body entirely — it reads a `refreshToken` cookie
 * formatted as "<userId>.<rawToken>" (see AuthController.kt) — so this route reconstructs that
 * cookie and calls it directly, bypassing the HttpClient abstraction which has no way to set an
 * arbitrary Cookie header.
 */
export async function POST() {
  try {
    const serverSession = await getSession();
    const refreshTokenToUse: string | undefined = serverSession?.refreshToken;

    if (!refreshTokenToUse) {
      // Clear whatever is there before giving up. Reaching this branch means the session cookies
      // are unusable — absent, expired, or signed with a key we no longer hold — and leaving them
      // in place means the browser presents them again on the very next request, so the client
      // retries a refresh that cannot succeed, indefinitely.
      await deleteSession();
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

    await createSession(newAccessToken, newRefreshToken);

    // No tokens in the body — see the login route.
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Refresh API Error:", error);
    await deleteSession();
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
