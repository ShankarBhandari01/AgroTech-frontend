/**
 * Application Service Factory
 * Implements Dependency Injection and Factory Pattern
 * Sets up all services with proper dependencies
 *
 * No tokens live here any more. Browser requests go to the same-origin `/api/proxy`, which reads
 * the httpOnly session cookie and attaches the Authorization header itself — so there is nothing
 * for this layer to hold, store, or hand out.
 */

import { createHttpClient, StorageRepository } from "../core/index";
import { AuthApiService } from "./auth-api.service";
import { DashboardApiService } from "./dashboard-api.service";
import { FarmerService } from "./farmers-api.service";
import { NotificationsApiService } from "./notifications-api.service";
import { RegistrationDraftsApiService } from "./registration-drafts-api.service";

let httpClient: ReturnType<typeof createHttpClient> | null = null;
let storageRepo: StorageRepository | null = null;
let authApiService: AuthApiService | null = null;
let dashboardApiService: DashboardApiService | null = null;
let farmerService: FarmerService | null = null;
let notificationsApiService: NotificationsApiService | null = null;
let registrationDraftsApiService: RegistrationDraftsApiService | null = null;

export function initializeServices() {
  const baseUrl = typeof window !== "undefined"
    ? "/api/proxy"
    : (process.env.NEXT_PUBLIC_API_URL_DEMO || "http://127.0.0.1:8080/api/v1");

  storageRepo = new StorageRepository({ prefix: "agri_" });

  httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    enableRetry: true,
    getTenantId: () => process.env.NEXT_PUBLIC_TENANT ?? null,
    onUnauthorized: async () => {
      try {
        // No body: the refresh token is read from the httpOnly cookie server-side. Bounded with a
        // 12s timeout so a slow/unreachable backend can't leave the `me` query pending forever,
        // which used to pin AuthGuard on "Authenticating…" indefinitely.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch("/api/auth/session/refresh", {
          method: "POST",
          signal: controller.signal,
        }).finally(() => clearTimeout(timeoutId));

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success) return true;

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:logout"));
        }
        return false;
      } catch {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:logout"));
        }
        return false;
      }
    },
    retryConfig: {
      maxRetries: 3,
      initialDelayMs: 300,
      maxDelayMs: 10000,
      backoffMultiplier: 2,
    },
  });

  authApiService = new AuthApiService(httpClient);
  dashboardApiService = new DashboardApiService(httpClient);
  farmerService = new FarmerService(httpClient);
  notificationsApiService = new NotificationsApiService(httpClient);
  registrationDraftsApiService = new RegistrationDraftsApiService(httpClient);
}

export function getHttpClient() {
  if (!httpClient) initializeServices();
  return httpClient!;
}

export function getStorageRepository() {
  if (!storageRepo) initializeServices();
  return storageRepo!;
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

export function getNotificationsApiService() {
  if (!notificationsApiService) initializeServices();
  return notificationsApiService!;
}

export function getRegistrationDraftsApiService() {
  if (!registrationDraftsApiService) initializeServices();
  return registrationDraftsApiService!;
}

// Initialize on import
if (typeof window !== "undefined") {
  initializeServices();
}

export { socketService } from "./socket.service";
