import "server-only";
import { JWTPayload, SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  buildChunkCookies,
  existingChunkCookieNames,
  readChunkedCookie,
} from "./cookie-chunks";

const secretKey =
  process.env.SESSION_SECRET ||
  "fallback-secret-for-development-only-do-not-use-in-production";
const encodedKey = new TextEncoder().encode(secretKey);

const SESSION_COOKIE = "session";
const REFRESH_COOKIE = "session_refresh";

export type AppSession = JWTPayload & {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string | Date;
};

export async function encrypt(payload: Record<string, unknown>) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(encodedKey);
}

export async function decrypt<T extends Record<string, unknown> = AppSession>(
  session: string | undefined = "",
): Promise<(T & JWTPayload) | null> {
  if (!session) return null;
  try {
    const { payload } = await jwtVerify(session, encodedKey, {
      algorithms: ["HS256"],
    });
    return payload as T & JWTPayload;
  } catch {
    return null;
  }
}

export async function createSession(accessToken: string, refreshToken: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // Encrypt separately so each logical value can be chunked independently.
  const sessionToken = await encrypt({ accessToken, expiresAt });
  const refreshSessionToken = refreshToken
    ? await encrypt({ refreshToken, expiresAt })
    : null;

  const cookieStore = await cookies();

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax" as const,
    path: "/",
  };

  // Clear only the parts that currently exist before writing new ones
  // (chunk count may differ). This avoids emitting many empty Set-Cookie
  // headers for chunk indices that were never used.
  const readExisting = (name: string) => cookieStore.get(name)?.value;
  for (const name of existingChunkCookieNames(SESSION_COOKIE, readExisting)) {
    cookieStore.delete(name);
  }
  for (const name of existingChunkCookieNames(REFRESH_COOKIE, readExisting)) {
    cookieStore.delete(name);
  }

  // Session token is large (wraps backend access token) -> chunk it.
  for (const { name, value } of buildChunkCookies(SESSION_COOKIE, sessionToken)) {
    cookieStore.set(name, value, cookieOptions);
  }

  if (refreshSessionToken) {
    for (const { name, value } of buildChunkCookies(
      REFRESH_COOKIE,
      refreshSessionToken,
    )) {
      cookieStore.set(name, value, cookieOptions);
    }
  }
}

export async function getSession(): Promise<AppSession | null> {
  const cookieStore = await cookies();
  const read = (name: string) => cookieStore.get(name)?.value;

  const session = readChunkedCookie(SESSION_COOKIE, read);
  const refreshSession = readChunkedCookie(REFRESH_COOKIE, read);

  if (!session) return null;

  const payload = await decrypt<AppSession>(session);
  const refreshPayload = await decrypt<Pick<AppSession, "refreshToken">>(
    refreshSession,
  );

  if (!payload) return null;

  return {
    ...payload,
    refreshToken: refreshPayload?.refreshToken,
  };
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const readExisting = (name: string) => cookieStore.get(name)?.value;
  for (const name of existingChunkCookieNames(SESSION_COOKIE, readExisting)) {
    cookieStore.delete(name);
  }
  for (const name of existingChunkCookieNames(REFRESH_COOKIE, readExisting)) {
    cookieStore.delete(name);
  }
}
