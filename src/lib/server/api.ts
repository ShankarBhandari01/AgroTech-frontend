import { cache } from 'react';
import { createHttpClient } from '../core';
import { AuthApiService } from '../services/auth-api.service';
import { DashboardApiService } from '../services/dashboard-api.service';
import { getSession } from '../session';
import { ADMIN_ROLES, rolesAllow, rolesFromAccessToken } from '../auth/roles';

const DEFAULT_SERVER_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL_DEMO ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  "http://127.0.0.1:8080/api/v1";

/**
 * Creates a FRESH instance of the API client for Server Actions.
 * Why? Next.js Server Actions run concurrently on the Node.js server.
 * If we use the globally cached 'getAuthApiService()' from index.ts,
 * we will leak state (like the isSessionDead flag or memoryAccessToken)
 * across different users, causing one user's login to fail if another's token expired.
 */
export function getServerAuthApi(meta?: { userAgent: string; ipAddress: string | null }) {
  const baseUrl = DEFAULT_SERVER_BASE_URL;

  const httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    // Disable client-side specific interceptors for the server
    enableRetry: false,
    // Always use the env tenant for server requests
    getTenantId: () => process.env.NEXT_PUBLIC_TENANT || "farmerxential-org",
  });

  if (meta) {
    httpClient.use({
      request: (config) => {
        config.headers = {
          ...config.headers,
          'User-Agent': meta.userAgent,
          // Omitted entirely when unknown. Sending a placeholder would have the backend record a
          // specific address as the sign-in location; absent, it resolves what it can and says
          // "Unknown IP" when it cannot — which is the truth.
          ...(meta.ipAddress ? { 'X-Forwarded-For': meta.ipAddress } : {}),
        };
        return config;
      }
    });
  }

  return new AuthApiService(httpClient);
}

/**
 * Stateless API client for React Server Components, authenticated from the session cookie.
 *
 * `cache()` scopes it to a single request: the dashboard renders six sections that each asked for
 * a client, which meant six JWT verifies and six client constructions per page render.
 */
export const getServerDashboardApi = cache(async () => {
  const session = await getSession();

  const httpClient = createHttpClient({
    baseUrl: DEFAULT_SERVER_BASE_URL,
    timeout: 30000,
    enableRetry: true,
    getTenantId: () => process.env.NEXT_PUBLIC_TENANT || "farmerxential-org",
    getToken: () => (session?.accessToken as string) || null,
  });

  return new DashboardApiService(httpClient);
});

/**
 * Server-side role check, so a page can decline to render (and therefore decline to fetch) rather
 * than rendering everything and letting a client-side guard hide it afterwards.
 */
export const getServerRoles = cache(async () => {
  const session = await getSession();
  return rolesFromAccessToken(session?.accessToken);
});

export async function isServerAdmin(): Promise<boolean> {
  return rolesAllow(await getServerRoles(), ADMIN_ROLES);
}

/**
 * The dashboard's headline stats, fetched once per request no matter how many sections ask.
 * Returns null on failure — callers render nothing rather than crashing the page.
 */
export const getDashboardStats = cache(async () => {
  try {
    const api = await getServerDashboardApi();
    return await api.getDashboardStatsReports();
  } catch (e: any) {
    console.warn('[dashboard] stats unavailable:', e?.message ?? e);
    return null;
  }
});

/**
 * Active alerts, normalised to a flat array and fetched once per request — the critical-alerts
 * banner and the alerts section both need them.
 */
export const getActiveAlerts = cache(async (): Promise<any[]> => {
  try {
    const api = await getServerDashboardApi();
    const report = await api.getActiveAlerts();
    if (Array.isArray(report)) return report;
    return report?.activeAlerts ?? report?.alerts ?? [];
  } catch (e: any) {
    console.warn('[dashboard] active alerts unavailable:', e?.message ?? e);
    return [];
  }
});
