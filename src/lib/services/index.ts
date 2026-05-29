/**
 * Application Service Factory
 * Implements Dependency Injection and Factory Pattern
 * Sets up all services with proper dependencies
 */

import { createHttpClient, StorageRepository } from "../core/index";
import { AuthRepository } from "../repositories/auth-repository";
import { AuthApiService } from "./auth-api.service";

let httpClient: ReturnType<typeof createHttpClient> | null = null;
let storageRepo: StorageRepository | null = null;
let authRepository: AuthRepository | null = null;
let authApiService: AuthApiService | null = null;

export function initializeServices() {
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

  // Initialize storage first (can work on both client and server)
  storageRepo = new StorageRepository({ prefix: "agri_" });

  // Initialize auth repository
  authRepository = new AuthRepository(storageRepo);

  // Initialize HTTP client with auth and error handling
  httpClient = createHttpClient({
    baseUrl,
    timeout: 30000,
    enableCache: true,
    enableRetry: true,
    getToken: () => authRepository?.getToken() ?? null,
    onUnauthorized: async () => {
      // Dispatch auth event for context to handle
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:logout"));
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

  // Initialize API services
  authApiService = new AuthApiService(httpClient);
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

// Initialize on import
if (typeof window !== "undefined") {
  initializeServices();
}
