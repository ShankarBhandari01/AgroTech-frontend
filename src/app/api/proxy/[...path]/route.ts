import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { isSafeSegment } from "@/lib/proxy-path";

/**
 * Generic backend proxy — every client-side call to the Kotlin API goes through this single
 * catch-all route instead of hitting the backend's own origin directly. The browser's network
 * tab only ever sees same-origin `/api/proxy/*` requests.
 *
 * The access token is attached HERE, read from the httpOnly session cookie, and a client-supplied
 * Authorization header is always discarded. That inversion is the point: the browser never needs
 * to hold a bearer token, so there is nothing in sessionStorage/localStorage or in the HTML for an
 * XSS to steal, and a stolen refresh token can't be replayed from another machine.
 */

const BACKEND_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL_DEMO || "http://127.0.0.1:8080/api/v1";

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "cookie",
  "accept-encoding",
  // Never forwarded from the client: the proxy is the sole authority on who the caller is.
  "authorization",
  "x-tenant",
  // Same principle, and it is not only cosmetic. The backend records these in the audit trail and
  // keys its per-IP rate limit on them, so a value the caller chose would put addresses of their
  // invention into an audit log, and would let them evade the login rate limit by sending a
  // different one every request. Stripped here and re-set below from Vercel's own value.
  "x-forwarded-for",
  "x-real-ip",
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "connection",
  "transfer-encoding",
  "set-cookie",
]);

/**
 * The caller's address as the platform saw it, not as the caller claimed it.
 *
 * Vercel appends the TCP peer to `x-forwarded-for` when it hands the request to this function, so
 * the LAST entry is the one Vercel established and the only one a caller cannot influence. Reading
 * the leftmost entry — the usual advice, and correct once a chain is trustworthy — would here
 * return whatever the browser chose to send.
 *
 * The backend keys its per-IP rate limit on what we forward and writes it into the audit trail, so
 * a value the caller controls is a rate limit they can evade and a log entry that is not evidence.
 */
function trustedClientIp(request: NextRequest): string | null {
  const chain = request.headers.get("x-forwarded-for");
  const last = chain?.split(",").map((part) => part.trim()).filter(Boolean).pop();
  // x-real-ip is Vercel's own single-value form; either is fine, neither is caller-settable here.
  return last ?? request.headers.get("x-real-ip")?.trim() ?? null;
}

async function forward(request: NextRequest, path: string[]): Promise<NextResponse> {
  if (!path.every(isSafeSegment)) {
    return NextResponse.json({ success: false, message: "Invalid path" }, { status: 400 });
  }

  const targetUrl = `${BACKEND_URL}/${path.join("/")}${request.nextUrl.search}`;

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers[key] = value;
    }
  });

  // Public endpoints (register, tenant-signup, activate) legitimately have no session — forward
  // them unauthenticated and let the backend decide, rather than 401ing here.
  const session = await getSession();
  const accessToken = session?.accessToken as string | undefined;
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const tenant = process.env.NEXT_PUBLIC_TENANT;
  if (tenant) {
    headers["X-Tenant"] = tenant;
  }

  // The caller's real address, forwarded under our own authority rather than theirs.
  const clientIp = trustedClientIp(request);
  if (clientIp) {
    headers["X-Forwarded-For"] = clientIp;
    headers["X-Real-IP"] = clientIp;
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  // Read the body as raw bytes, NOT text: request.text() decodes as UTF-8, which corrupts binary
  // payloads (e.g. an image's 0x89 byte becomes the U+FFFD replacement char), breaking file uploads.
  // arrayBuffer() preserves the exact bytes for both binary (multipart) and text (JSON) requests.
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let backendResponse: Response;
  try {
    backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
    });
  } catch (err: any) {
    console.error(`[PROXY ERROR] ${request.method} ${targetUrl} failed:`, err?.message || err);
    return NextResponse.json(
      { success: false, message: err?.message || "Upstream service unavailable" },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  backendResponse.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  const responseBody = await backendResponse.arrayBuffer();
  return new NextResponse(responseBody, {
    status: backendResponse.status,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await params).path);
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await params).path);
}
export async function PUT(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await params).path);
}
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await params).path);
}
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await params).path);
}
