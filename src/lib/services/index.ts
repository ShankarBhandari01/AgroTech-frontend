/**
 * Application Service Factory
 * Implements Dependency Injection and Factory Pattern
 * Sets up all services with proper dependencies
 */

import { createHttpClient, StorageRepository } from "../core/index";
import { AuthRepository } from "../repositories/auth-repository";
import { AuthApiService } from "./auth-api.service";
import { DashboardApiService } from "./dashboard-api.service";
import { FarmerService } from "./farmers-api.service";

let httpClient: ReturnType<typeof createHttpClient> | null = null;
let storageRepo: StorageRepository | null = null;
let authRepository: AuthRepository | null = null;
let authApiService: AuthApiService | null = null;
let dashboardApiService: DashboardApiService | null = null;
let farmerService: FarmerService | null = null;

export function initializeServices() {
  const baseUrl = typeof window !== "undefined"
    ? "/api/proxy"
    : (process.env.NEXT_PUBLIC_API_URL_DEMO || "http://127.0.0.1:8080/api/v1");

  // Initialise storage first
  storageRepo = new StorageRepository({ prefix: "agri_" });

  // Initialise auth repository
  authRepository = new AuthRepository();

  // Initialise HTTP client with auth and error handling
  httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    enableCache: true,
    enableRetry: true,
    getTenantId: () =>
      authRepository?.getTenantId() ?? process.env.NEXT_PUBLIC_TENANT!,
    getToken: () => authRepository?.getToken() ?? null,
    onUnauthorized: async () => {
      try {
        // Send THIS tab's own refresh token (sessionStorage-backed) — previously this route was
        // called with no body at all, so it silently refreshed whichever session happened to be
        // in the shared browser-wide cookie, not necessarily this tab's own user.
        //
        // Bounded with a 12s timeout: without it, a slow/unreachable backend (common right after
        // the user returns to a long-idle tab) leaves this fetch hanging forever, so the `me` query
        // that awaits it never settles and AuthGuard is stuck on "Authenticating…" indefinitely.
        // On timeout we abort → treat as a failed refresh → the session is torn down and the user
        // is sent to /login rather than staring at a spinner.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch("/api/auth/session/refresh", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refreshToken: authRepository?.getRefreshToken() }),
          signal: controller.signal,
        }).finally(() => clearTimeout(timeoutId));

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success) {
           // Store BOTH tokens — the refresh token rotates on every use, so failing to persist
           // the new one here meant the *second* refresh attempt would always fail (it would
           // present an already-consumed token).
           authRepository?.setTokens(data.accessToken, data.refreshToken);
           return true;
        } else {
           if (typeof window !== "undefined") {
             window.dispatchEvent(new Event("auth:logout"));
           }
           return false;
        }
      } catch (err) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:logout"));
        }
        return false;
      }
    },
    cacheConfig: {
      ttl: 5 * 60 * 1000, // 5 minutes
      maxSize: 100,
    },
    retryConfig: {
      maxRetries: 3,
      initialDelayMs: 100,
      maxDelayMs: 10000,
      backoffMultiplier: 2,
    },
  });

  // Initialise API services
  authApiService = new AuthApiService(httpClient);

  // Initialise DashboardService
  dashboardApiService = new DashboardApiService(httpClient);

  // Initialise FarmerService
  farmerService = new FarmerService(httpClient);
}

export function getHttpClient() {
  if (!httpClient) initializeServices();
  return httpClient!;
}

export function getStorageRepository() {
  if (!storageRepo) initializeServices();
  return storageRepo!;
}

export function getAuthRepository() {
  if (!authRepository) initializeServices();
  return authRepository!;
}

export function getAuthApiService() {
  if (!authApiService) initializeServices();
  return authApiService!;
}

export function getDashboardApiService() {
  if (!dashboardApiService) initializeServices();
  return dashboardApiService!;
}

export function getFarmerService() {
  if (!farmerService) initializeServices();
  return farmerService!;
}

// Initialize on import
if (typeof window !== "undefined") {
  initializeServices();
}

export { socketService } from "./socket.service";
