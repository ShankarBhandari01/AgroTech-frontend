import { createHttpClient } from '../core';
import { AuthApiService } from '../services/auth-api.service';
import { DashboardApiService } from '../services/dashboard-api.service';
import { getSession } from '../session';

/**
 * Creates a FRESH instance of the API client for Server Actions.
 * Why? Next.js Server Actions run concurrently on the Node.js server.
 * If we use the globally cached 'getAuthApiService()' from index.ts,
 * we will leak state (like the isSessionDead flag or memoryAccessToken)
 * across different users, causing one user's login to fail if another's token expired.
 */
export function getServerAuthApi(meta?: { userAgent: string; ipAddress: string }) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL_DEMO!;
  
  const httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    // Disable client-side specific interceptors for the server
    enableCache: false,
    enableRetry: false, 
    // Always use the env tenant for server requests
    getTenantId: () => process.env.NEXT_PUBLIC_TENANT!,
    // No tokens are stored in memory on the server action client
    getToken: () => null,
  });

  if (meta) {
    httpClient.use({
      request: (config) => {
        config.headers = {
          ...config.headers,
          'User-Agent': meta.userAgent,
          'X-Forwarded-For': meta.ipAddress,
        };
        return config;
      }
    });
  }

  return new AuthApiService(httpClient);
}

/**
 * Creates a stateless API client for React Server Components.
 * Reads the decrypted session cookie securely on the server to authenticate requests.
 */
export async function getServerDashboardApi() {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL_DEMO!;
  const session = await getSession();
  
  const httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    enableCache: false, // In Next.js, we rely on fetch() caching instead of memory maps
    enableRetry: true, 
    getTenantId: () => process.env.NEXT_PUBLIC_TENANT!,
    getToken: () => (session?.accessToken as string) || null,
  });

  return new DashboardApiService(httpClient);
}
