import { NextResponse } from "next/server";
import { createSession } from "@/lib/session";
import { getServerAuthApi } from "@/lib/server/api";
import { HttpResponse } from "@/lib/core/http-client";

// The backend's Set-Cookie value is "<userId>.<rawRefreshToken>" (see AuthController.kt /
// buildRefreshTokenCookie) — the exact compound string /auth/refresh and /auth/logout expect
// back as the refreshToken cookie value. Extracting it here means the client can hold onto this
// one opaque string (in sessionStorage) without needing to separately track userId itself.
function extractRefreshToken(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";

  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];

  for (const header of headers) {
    const match = header.match(/(?:^|,\s*)refreshToken=([^;]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }

  return "";
}

export async function POST(request: Request) {
  try {
    const credentials = await request.json();
    const userAgent = request.headers.get("user-agent") || "Unknown Device";
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    const authApi = getServerAuthApi({ userAgent, ipAddress });
    const response = (await authApi.login(
      credentials.email,
      credentials.password,
      credentials.remember,
      true,
    )) as HttpResponse<any>;

    const accessToken = response.data.data?.token;
    if (!accessToken) {
      return NextResponse.json(
        { success: false, error: "Invalid response from server" },
        { status: 502 },
      );
    }

    const refreshToken = extractRefreshToken(
      response.headers["set-cookie"] || response.headers["Set-Cookie"],
    );

    // Dual-write: the shared httpOnly cookie session keeps the existing Server-Component
    // dashboard sections (getServerDashboardApi) working exactly as before — those genuinely
    // cannot be made tab-specific (Server Components run before any browser JS/sessionStorage
    // exists), so they fall back to "whichever tab logged in most recently" rather than being
    // broken outright. Every other call in the app (everything routed through the client-side
    // HttpClient / the /api/proxy layer) is now driven by the per-tab token below instead, which
    // IS correctly isolated.
    await createSession(accessToken, refreshToken);

    return NextResponse.json({
      success: true,
      accessToken,
      refreshToken,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Login failed" },
      { status: error?.status || 401 },
    );
  }
}
