/**
 * Path-segment validation for the backend proxy (src/app/api/proxy/[...path]/route.ts).
 *
 * Lives here rather than in the route file because Next validates the exports of a route module —
 * a helper exported from it is a build error — and this needs to be reachable from a test.
 */

/**
 * A catch-all path segment is exactly one URL path component. Anything that decodes to `.`, `..`,
 * or contains a slash could walk above the API's base path once the string is handed to fetch(),
 * reaching unrelated routes on the backend host. Browsers normalise these away; a client that
 * doesn't (curl --path-as-is, any HTTP library) does not.
 */
export function isSafeSegment(segment: string): boolean {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return false; // malformed percent-encoding
  }
  return decoded !== "." && decoded !== ".." && !/[/\\]/.test(decoded);
}
