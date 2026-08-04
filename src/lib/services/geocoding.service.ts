/**
 * Address verification via OpenStreetMap Nominatim — a free, keyless geocoder, consistent with the
 * OSM tiles the FarmMapper already renders. Verifying a typed address against this external source
 * confirms it resolves to a real place AND returns the authoritative state + LGA (Nominatim exposes
 * a Nigerian LGA as `address.county`/`state_district`), which is how we "pull the LGA according to
 * the state" without a hand-maintained lookup table.
 *
 * Usage policy: max ~1 request/second and no heavy bulk use — so callers must trigger this on an
 * explicit user action (a "Verify" click), never on every keystroke.
 */

const NOMINATIM_SEARCH = 'https://nominatim.openstreetmap.org/search';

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
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '1',
    countrycodes: 'ng',
  });

  const res = await fetch(`${NOMINATIM_SEARCH}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: opts.signal,
  });
  if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);

  const data = await res.json();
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
