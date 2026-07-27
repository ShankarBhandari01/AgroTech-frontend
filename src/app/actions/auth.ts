"use server";

import { createSession, deleteSession } from "@/lib/session";
import { LoginType } from "@/types";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getServerAuthApi } from "@/lib/server/api";
import { HttpResponse } from "@/lib/core/http-client";

export async function loginUser(credentials: LoginType) {
  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "Unknown Device";
    const ipAddress = headersList.get("x-forwarded-for") || "127.0.0.1";

    const authApi = getServerAuthApi({ userAgent, ipAddress });

    // We request the full HttpResponse to access the Set-Cookie headers
    const response = (await authApi.login(
      credentials.email,
      credentials.password,
      credentials.remember,
      true,
    )) as HttpResponse<any>;

    const data = response.data;
    // Extract refreshToken from Set-Cookie header safely
    let refreshToken = "";
    const setCookieHeader =
      response.headers["set-cookie"] || response.headers["Set-Cookie"];

    if (setCookieHeader) {
      if (Array.isArray(setCookieHeader)) {
        // Handle array of cookies
        const rtCookie = setCookieHeader.find((c) =>
          c.includes("refreshToken="),
        );
        if (rtCookie) {
          const match = rtCookie.match(/refreshToken=([^;]+)/);
          if (match) refreshToken = match[1];
        }
      } else if (typeof setCookieHeader === "string") {
        // Handle single cookie string
        const match = setCookieHeader.match(/refreshToken=([^;]+)/);
        if (match) refreshToken = match[1];
      }
    }

    // response.data is the raw backend envelope ({success, message, data: {token, refreshToken}})
    // — the backend's login response has no `tokens`/`user` wrapper (see the real /api/auth/login
    // route handler, which already reads this correctly via response.data.data?.token).
    if (data.data?.token) {
      // Store in Next.js encrypted cookies (now split to avoid 4KB limit)
      await createSession(data.data.token, refreshToken);
      revalidatePath("/", "layout");
      return { success: true, accessToken: data.data.token };
    }

    return { success: false, error: "Invalid response from server" };
  } catch (error: any) {
    return { success: false, error: error.message || "An error occurred" };
  }
}

export async function logoutUser() {
  try {
    const authApi = getServerAuthApi();
    await authApi.logout();
  } catch (e) {
    // Ignore backend errors on logout
  }
  await deleteSession();
  revalidatePath("/", "layout");
  return { success: true };
}
