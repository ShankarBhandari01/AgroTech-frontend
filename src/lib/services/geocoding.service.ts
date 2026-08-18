/**
 * Address verification via OpenStreetMap Nominatim — a free, keyless geocoder, consistent with the
 * OSM tiles the FarmMapper already renders. Verifying a typed address against this external source
 * confirms it resolves to a real place AND returns the authoritative state + LGA (Nominatim exposes
 * a Nigerian LGA as `address.county`/`state_district`), which is how we "pull the LGA according to
 * the state" without a hand-maintained lookup table.
 *
 * Nominatim is reached through our own /api/geocode rather than directly. Calling it from the
 * browser did not work at all: `connect-src` allows only same-origin and the API, so the Content
 * Security Policy blocked the request and this surfaced as "Failed to fetch". The route handler
 * also sets the User-Agent Nominatim's usage policy requires — a header script cannot set — and
 * caches responses, which browser-side calls could not do either.
 *
 * Usage policy: max ~1 request/second and no heavy bulk use — so callers must trigger this on an
 * explicit user action (a "Verify" click), never on every keystroke. That matters more now than it
 * did: every user's lookups leave from one server address rather than their own.
 */

const GEOCODE_ENDPOINT = '/api/geocode';

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lng: number;
  /** Resolved state as the external source sees it — compare against the user's selected state. */
  state?: string;
  /** Resolved Local Government Area (Nominatim `county`/`state_district`/`city_district`). */
  lga?: string;
  /** OSM importance score in [0,1] — a rough confidence for the match. */
  confidence: number;
  raw: unknown;
}

interface VerifyOptions {
  /** Bias/scope the search to a state so ambiguous place names resolve within the right region. */
  state?: string;
  signal?: AbortSignal;
}

/**
 * Resolve a free-text address to a single best match within Nigeria. Returns `null` when nothing
 * matches (so the caller can show "couldn't verify"); throws only on network/HTTP failure.
 */
export async function verifyAddress(query: string, opts: VerifyOptions = {}): Promise<GeocodeResult | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const q = [trimmed, opts.state, 'Nigeria'].filter(Boolean).join(', ');
  // Only the query is sent: the Nominatim-specific parameters (format, limit, countrycodes) belong
  // to the route handler now, so the upstream contract lives in one place rather than being
  // assembled here and re-read there.
  const params = new URLSearchParams({ q });

  const res = await fetch(`${GEOCODE_ENDPOINT}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: opts.signal,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    // The route handler explains itself — rate-limited, timed out, unavailable — and that wording
    // is what the person filling in the form should read, rather than a status code.
    throw new Error(payload?.message ?? `Address lookup failed (${res.status})`);
  }

  const data = payload?.data;
  if (!Array.isArray(data) || data.length === 0) return null;

  const top = data[0];
  const a = top.address ?? {};
  return {
    displayName: top.display_name,
    lat: parseFloat(top.lat),
    lng: parseFloat(top.lon),
    state: a.state,
    lga: a.county ?? a.state_district ?? a.city_district ?? a.municipality ?? a.suburb,
    confidence: typeof top.importance === 'number' ? top.importance : 0,
    raw: top,
  };
}
