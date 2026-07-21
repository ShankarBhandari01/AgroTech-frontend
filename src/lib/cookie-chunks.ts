import "server-only";

/**
 * Cookie chunking utilities.
 *
 * Browsers reject individual cookies larger than ~4KB. Our encrypted session
 * wraps the backend access token (which carries a large roles/permissions
 * payload), so a single cookie easily exceeds that limit and is silently
 * dropped by the browser. To stay stateless (no Redis/DB), we split a large
 * value across multiple sub-4KB cookies and reassemble them on read.
 *
 * Layout for a logical cookie named `session`:
 *   session.0 = <chunk 0>
 *   session.1 = <chunk 1>
 *   ...
 * A small marker cookie `session` stores the chunk count, e.g. "chunks:3".
 */

// Keep chunks comfortably below the ~4KB browser limit (accounting for
// cookie name, attributes, and encoding overhead).
export const MAX_CHUNK_SIZE = 3500;

const CHUNK_MARKER_PREFIX = "chunks:";

export interface ChunkCookie {
  name: string;
  value: string;
}

export function splitIntoChunks(value: string, size = MAX_CHUNK_SIZE): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += size) {
    chunks.push(value.slice(i, i + size));
  }
  return chunks.length > 0 ? chunks : [""];
}

/**
 * Build the list of cookies to SET for a logical cookie name.
 * The base cookie holds a marker with the chunk count so the reader knows
 * how many parts to reassemble.
 */
export function buildChunkCookies(baseName: string, value: string): ChunkCookie[] {
  const chunks = splitIntoChunks(value);
  const cookies: ChunkCookie[] = [
    { name: baseName, value: `${CHUNK_MARKER_PREFIX}${chunks.length}` },
  ];
  chunks.forEach((chunk, index) => {
    cookies.push({ name: `${baseName}.${index}`, value: chunk });
  });
  return cookies;
}

/**
 * Reassemble a logical cookie value from a cookie accessor.
 * `getCookie` should return the raw string value (or undefined) for a name.
 */
export function readChunkedCookie(
  baseName: string,
  getCookie: (name: string) => string | undefined,
): string | undefined {
  const base = getCookie(baseName);
  if (!base) return undefined;

  // Backward compatibility: if the base cookie is not a marker, it holds the
  // full value directly (legacy non-chunked session cookie).
  if (!base.startsWith(CHUNK_MARKER_PREFIX)) {
    return base;
  }

  const count = Number.parseInt(base.slice(CHUNK_MARKER_PREFIX.length), 10);
  if (!Number.isFinite(count) || count <= 0) return undefined;

  let value = "";
  for (let i = 0; i < count; i += 1) {
    const part = getCookie(`${baseName}.${i}`);
    if (part === undefined) return undefined; // Missing chunk -> invalid
    value += part;
  }
  return value;
}

/**
 * All cookie names that could belong to a chunked cookie, so callers can
 * delete every part. We probe a generous upper bound of chunk indices.
 */
export function chunkCookieNames(baseName: string, maxChunks = 20): string[] {
  const names = [baseName];
  for (let i = 0; i < maxChunks; i += 1) {
    names.push(`${baseName}.${i}`);
  }
  return names;
}

/**
 * Given a cookie reader, return the names of the chunk cookies that currently
 * EXIST for a logical cookie (base marker + the exact number of parts it
 * declares). This avoids emitting deletes for chunk indices that were never
 * set (which would produce many useless empty Set-Cookie headers).
 */
export function existingChunkCookieNames(
  baseName: string,
  getCookie: (name: string) => string | undefined,
): string[] {
  const base = getCookie(baseName);
  if (base === undefined) return [];

  const names = [baseName];
  if (base.startsWith(CHUNK_MARKER_PREFIX)) {
    const count = Number.parseInt(base.slice(CHUNK_MARKER_PREFIX.length), 10);
    if (Number.isFinite(count) && count > 0) {
      for (let i = 0; i < count; i += 1) {
        names.push(`${baseName}.${i}`);
      }
    }
  } else {
    // Legacy single-value cookie: only the base exists.
    // Still probe .0 in case an older writer used it.
    if (getCookie(`${baseName}.0`) !== undefined) names.push(`${baseName}.0`);
  }
  return names;
}
