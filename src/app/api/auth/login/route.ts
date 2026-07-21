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

    const accessToken = response.data?.tokens?.accessToken;
    if (!accessToken) {
      return NextResponse.json(
        { success: false, error: "Invalid response from server" },
        { status: 502 },
      );
    }

    const refreshToken = extractRefreshToken(
      response.headers["set-cookie"] || response.headers["Set-Cookie"],
    );

    await createSession(accessToken, refreshToken);

    return NextResponse.json({
      success: true,
      accessToken,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Login failed" },
      { status: error?.status || 401 },
    );
  }
}
