import { NextResponse } from "next/server";
import { deleteSession, getSession } from "@/lib/session";

const BACKEND_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL_DEMO!;
const TENANT_ID = process.env.NEXT_PUBLIC_TENANT!;

/**
 * The backend's /auth/logout reads the refreshToken cookie to know whose session to revoke (see
 * AuthController.kt) — routing logout through the generic /api/proxy would send an Authorization
 * header but no such cookie, so the backend would silently skip revocation (no error, just a
 * no-op) despite returning success. This dedicated route rebuilds that cookie from our own
 * httpOnly session, so logout genuinely revokes the session server-side.
 */
export async function POST() {
  const session = await getSession();
  const refreshToken: string | undefined = session?.refreshToken;

  if (refreshToken) {
    try {
      await fetch(`${BACKEND_URL}/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Tenant": TENANT_ID,
          Cookie: `refreshToken=${refreshToken}`,
        },
      });
    } catch {
      // Best-effort — the client clears its own local session state regardless.
    }
  }

  await deleteSession();
  return NextResponse.json({ success: true });
}
