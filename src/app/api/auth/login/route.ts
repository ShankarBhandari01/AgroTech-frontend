import { trustedClientIp } from "@/lib/client-ip";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/session";
import { getServerAuthApi } from "@/lib/server/api";
import { HttpResponse } from "@/lib/core/http-client";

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
    // The trustworthy entry, not the leftmost one, and never a stand-in. This value is forwarded
    // to the backend as X-Forwarded-For and stored as the sign-in record's IP, so the leftmost
    // entry — which the caller controls — would put an address of their choosing into the audit
    // trail. Falling back to "127.0.0.1" was worse still: it recorded a specific, plausible,
    // untrue address as fact. Null means unknown, and the backend says so.
    const ipAddress = trustedClientIp(request.headers);

    const authApi = getServerAuthApi({ userAgent, ipAddress });
    const response = (await authApi.login(
      credentials.email,
      credentials.password,
      credentials.remember,
      true,
    )) as HttpResponse<any>;

    const accessToken = response?.data?.data?.token;
    if (!accessToken) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password. Please check your credentials and try again." },
        { status: 401 },
      );
    }

    const refreshToken = extractRefreshToken(
      response?.headers?.["set-cookie"] || response?.headers?.["Set-Cookie"],
    );

    await createSession(accessToken, refreshToken);

    // Deliberately no tokens in the body: they live only in the httpOnly session cookie, and
    // /api/proxy attaches them server-side. Returning them here is what used to put a bearer token
    // (and a long-lived refresh token) into sessionStorage, one XSS away from account takeover.
    return NextResponse.json({ success: true });
  } catch (error: any) {
    const status = error?.status || error?.response?.status || 401;
    let errorMessage =
      error?.response?.data?.message ||
      error?.response?.message ||
      error?.message;

    // Sanitize technical fetch/network/500 errors into clean, user-friendly messages
    if (!errorMessage || typeof errorMessage !== "string" || errorMessage.toLowerCase().includes("fetch") || errorMessage.toLowerCase().includes("econnrefused")) {
      errorMessage = "Unable to connect to the authentication service. Please check your network or try again shortly.";
    } else if (status === 401 && (errorMessage.includes("HTTP 401") || errorMessage.toLowerCase().includes("unauthorized") || errorMessage.toLowerCase().includes("bad credentials"))) {
      errorMessage = "Invalid email or password. Please check your credentials and try again.";
    }

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: status >= 400 && status < 600 ? status : 401 },
    );
  }
}
