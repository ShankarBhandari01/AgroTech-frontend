import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side address lookup against OpenStreetMap Nominatim.
 *
 * The browser used to call Nominatim directly and the request never left it: `connect-src` in
 * next.config.js lists only `'self'` and the API origins, so the Content Security Policy blocked it
 * and the component reported "Failed to fetch". Widening the CSP would have fixed the symptom while
 * contradicting the rule the CSP exists to state — everything this app fetches is same-origin.
 *
 * Doing it here fixes two things the browser could not:
 *
 *  * **Identification.** Nominatim's usage policy requires a User-Agent identifying the
 *    application, and a browser will not let script set that header. Unidentified traffic is what
 *    gets an application blocked.
 *  * **Caching.** An address resolves to the same place indefinitely, so the same query from twenty
 *    people should be one request upstream, not twenty. The `revalidate` below is Next's own fetch
 *    cache — no cache infrastructure to introduce.
 *
 * Note this concentrates every user's lookups onto one server IP, where before they were spread
 * across each user's own. That is what makes the caching load-bearing rather than an optimisation,
 * and why callers must still only fire this on an explicit action rather than per keystroke.
 */

const NOMINATIM_SEARCH = "https://nominatim.openstreetmap.org/search";

/** Nominatim asks that applications identify themselves and give a contact. */
const USER_AGENT =
  process.env.NOMINATIM_USER_AGENT ??
  "AgriEWS/1.0 (Nigerian agricultural early-warning platform)";

/** An address does not move. A day is conservative; the upstream data changes far more slowly. */
const CACHE_SECONDS = 60 * 60 * 24;

/** Long enough for a slow upstream, short enough that the form does not appear to hang. */
const UPSTREAM_TIMEOUT_MS = 8000;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ success: false, message: "Missing address" }, { status: 400 });
  }
  // Bounded before it is forwarded: this endpoint is unauthenticated and reachable by anyone, so an
  // arbitrarily long string must not become an arbitrarily long upstream URL in our name.
  if (query.length > 300) {
    return NextResponse.json({ success: false, message: "Address is too long" }, { status: 400 });
  }

  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "1",
    countrycodes: "ng",
  });

  try {
    const upstream = await fetch(`${NOMINATIM_SEARCH}?${params.toString()}`, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: CACHE_SECONDS },
    });

    if (!upstream.ok) {
      // 429 is the one worth passing through honestly: it means we are being rate-limited, and a
      // generic 502 would send whoever debugs it looking at the network instead of the quota.
      const status = upstream.status === 429 ? 429 : 502;
      return NextResponse.json(
        {
          success: false,
          message:
            upstream.status === 429
              ? "Address lookups are rate-limited right now. Please try again shortly."
              : "Address lookup is unavailable right now.",
        },
        { status },
      );
    }

    const data = await upstream.json();
    return NextResponse.json({ success: true, data: Array.isArray(data) ? data : [] });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json(
      {
        success: false,
        message: timedOut
          ? "Address lookup timed out. Please try again."
          : "Address lookup is unavailable right now.",
      },
      { status: 504 },
    );
  }
}
