import { NextRequest, NextResponse } from "next/server";

/**
 * Generic backend proxy — every client-side call to the Kotlin API goes through this single
 * catch-all route instead of hitting the backend's own origin directly. The browser's network
 * tab only ever sees same-origin `/api/proxy/*` requests; the real backend URL is never bundled
 * into client JS (unlike the old NEXT_PUBLIC_API_URL_DEMO-based direct client calls).
 *
 * Auth (Authorization header, X-Tenant header) is relayed straight through from the incoming
 * request — the client attaches its own tab's token (read from sessionStorage, see
 * AuthRepository) before calling this route, exactly as it used to attach it when calling the
 * backend directly. This route does not read or write any session cookie; it's a stateless
 * pass-through, which is what makes per-tab isolation possible — nothing here is shared state.
 */

const BACKEND_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL_DEMO!;

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "cookie", // never forward the browser's own cookies to the backend — auth travels via Authorization header only
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "connection",
  "transfer-encoding",
  "set-cookie", // the backend's own cookies are irrelevant to this stateless proxy flow
]);

async function forward(request: NextRequest, path: string[]): Promise<NextResponse> {
  const targetUrl = `${BACKEND_URL}/${path.join("/")}${request.nextUrl.search}`;

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers[key] = value;
    }
  });

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const body = hasBody ? await request.text() : undefined;

  let backendResponse: Response;
  try {
    backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.length > 0 ? body : undefined,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Upstream service unavailable" },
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
