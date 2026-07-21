/**
 * Authentication Interceptor
 * Implements token management in requests
 * Provides token injection and 401 error handling
 */

import { Interceptor, HttpError, RequestConfig, HttpClient, HttpResponse } from "./http-client";

export interface AuthInterceptorConfig {
  getTenantId: () => string | null;
  getToken: () => string | null;
  onUnauthorized?: () => boolean | Promise<boolean>;
  httpClient?: HttpClient;
}

export class AuthInterceptor implements Interceptor {
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;
  private isSessionDead = false;

  constructor(private config: AuthInterceptorConfig) {}
  
  request = async (config: RequestConfig): Promise<RequestConfig> => {
    // If a new login request is starting, reset the dead session flag
    if (config.url.includes("/auth/login")) {
      this.isSessionDead = false;
    }

    // If the session is already marked as dead, don't hit the network at all
    if (this.isSessionDead && !config.url.includes("/auth/login") && !config.url.includes("/auth/refresh")) {
      throw new HttpError("Session expired", { status: 401, isRetryable: false, config });
    }

    // If a token refresh is currently in progress, wait for it before proceeding
    if (this.isRefreshing && this.refreshPromise && !config.url.includes("/auth/refresh") && !config.url.includes("/auth/login")) {
      try {
        const refreshed = await this.refreshPromise;
        if (!refreshed) {
           // If refresh failed, reject this pending request immediately without hitting the backend
           throw new HttpError("Authentication failed", { status: 401, isRetryable: false, config });
        }
      } catch (err) {
         throw new HttpError("Authentication failed", { status: 401, isRetryable: false, config });
      }
    }

    const token = this.config.getToken();
    const tenantId = this.config.getTenantId();

    config.headers = {
      ...config.headers,
      "X-Tenant": tenantId!,
    };

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  };

  error = async (error: HttpError): Promise<never | HttpResponse> => {
    const isAuthRoute = error.config?.url.includes("/auth/refresh") || error.config?.url.includes("/auth/login");

    // Handle 403 Forbidden directly by logging out (as requested by user)
    if (error.status === 403 && !isAuthRoute) {
      this.isSessionDead = true;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:logout"));
      }
      throw error;
    }

    if (error.status === 401 && this.config.onUnauthorized && this.config.httpClient && error.config && !isAuthRoute) {
      // If we already know the session is dead, don't attempt another refresh
      if (this.isSessionDead) {
        throw error;
      }

      // Avoid parallel refresh calls
      if (!this.isRefreshing) {
        this.isRefreshing = true;
        this.refreshPromise = Promise.resolve(this.config.onUnauthorized());
      }
      
      const refreshed = await this.refreshPromise;
      
      if (!refreshed) {
        this.isSessionDead = true;
      }

      this.isRefreshing = false;
      this.refreshPromise = null;

      if (refreshed) {
        // Retry original request
        const retryConfig = { ...error.config };
        // Strip out the url prefix since httpClient.request will prepend it again
        if (retryConfig.url.startsWith("http")) {
            // httpClient handles baseUrl, so we only want the path
            const urlObj = new URL(retryConfig.url);
            retryConfig.url = urlObj.pathname + urlObj.search;
        }
        
        return await this.config.httpClient.request(retryConfig);
      } else {
        // If refresh failed, throw immediately
        throw error;
      }
    }
    throw error;
  };
}
