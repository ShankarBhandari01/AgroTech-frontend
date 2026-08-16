import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

/**
 * The single, deliberate exception to "the browser never holds a token".
 *
 * A WebSocket handshake can't carry an Authorization header — the browser API only lets us set
 * `Sec-WebSocket-Protocol` — and the backend authenticates the upgrade from that. So the socket
 * layer fetches the access token here, holds it in a module variable for the lifetime of the
 * connection, and never persists it. That is strictly weaker than pure cookie auth (a script on
 * the page can call this route too) but strictly stronger than the previous design: nothing is
 * written to sessionStorage, so nothing survives a reload, and the long-lived refresh token is
 * never reachable from JavaScript at all.
 */
export async function GET() {
  const session = await getSession();
  const token = session?.accessToken as string | undefined;

  if (!token) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  return NextResponse.json(
    { success: true, token },
    { headers: { "Cache-Control": "no-store" } },
  );
}
