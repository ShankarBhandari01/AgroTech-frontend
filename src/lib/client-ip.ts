/**
 * The caller's address as the platform saw it, not as the caller claimed it.
 *
 * Vercel appends the TCP peer to `x-forwarded-for` when it hands a request to a function, so the
 * LAST entry is the one Vercel established and the only one a caller cannot influence. Reading the
 * leftmost entry — the usual advice, and correct once a chain is already trustworthy — returns
 * whatever the browser chose to send.
 *
 * This matters because of what happens downstream. Both routes that reach the backend forward this
 * value as `X-Forwarded-For`, and the backend records it in the audit trail and keys its per-IP
 * login rate limit on it. A caller-chosen value is therefore an audit entry that is not evidence,
 * and a rate limit that can be evaded by sending a different address every request.
 *
 * Lives here rather than in either route because there are two paths to the backend — the generic
 * proxy and the dedicated login route — and they had drifted: the proxy took the trustworthy entry
 * while login took the caller-controlled one and invented `127.0.0.1` when it found nothing. One
 * implementation is the only way that stays fixed.
 */
export function trustedClientIp(headers: Headers): string | null {
  const chain = headers.get("x-forwarded-for");
  const last = chain
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .pop();

  // x-real-ip is Vercel's own single-value form; neither is caller-settable at this point.
  return last ?? headers.get("x-real-ip")?.trim() ?? null;
}
