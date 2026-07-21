import { NextResponse } from "next/server";
import { getSession, createSession, deleteSession } from "@/lib/session";
import { getServerAuthApi } from "@/lib/server/api";
import { HttpResponse } from "@/lib/core/http-client";

export async function POST(request: Request) {
  try {
    const session = await getSession();

    if (!session || !session.refreshToken) {
      return NextResponse.json(
        { success: false, message: "No refresh token available" },
        { status: 401 },
      );
    }

    const authApi = getServerAuthApi();

    try {
      // Pass refreshToken and request full response
      const response = (await authApi.refresh(
        session.refreshToken as string,
        true,
      )) as HttpResponse<any>;
      const data = response.data;

      // Extract new refreshToken if provided
      const setCookieHeader =
        response.headers["set-cookie"] || response.headers["Set-Cookie"];
      let newRefreshToken = session.refreshToken; // fallback to old if not rotated

      if (setCookieHeader) {
        if (Array.isArray(setCookieHeader)) {
          // Handle array of cookies
          const rtCookie = setCookieHeader.find((c) =>
            c.includes("refreshToken="),
          );
          if (rtCookie) {
            const match = rtCookie.match(/refreshToken=([^;]+)/);
            if (match) newRefreshToken = match[1];
          }
        } else if (typeof setCookieHeader === "string") {
          // Handle single cookie string
          const match = setCookieHeader.match(/refreshToken=([^;]+)/);
          if (match) newRefreshToken = match[1];
        }
      }

      if (data.tokens?.accessToken) {
        // Because of our updated session.ts, this will securely store them as two separate < 4KB cookies
        await createSession(data.tokens.accessToken, newRefreshToken as string);
        return NextResponse.json({
          success: true,
          tokens: { accessToken: data.tokens.accessToken },
        });
      }
    } catch (apiError: any) {
      await deleteSession();
      return NextResponse.json(
        {
          success: false,
          message: apiError.message || "Failed to refresh token",
        },
        { status: 401 },
      );
    }

    await deleteSession();
    return NextResponse.json(
      { success: false, message: "Invalid server response" },
      { status: 401 },
    );
  } catch (error) {
    console.error("Refresh API Error:", error);
    await deleteSession();
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
