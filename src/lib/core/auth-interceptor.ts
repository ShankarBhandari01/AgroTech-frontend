/**
 * Authentication Interceptor
 * Implements token management in requests
 * Provides token injection and 401 error handling
 */

import { Interceptor, HttpError, RequestConfig, HttpClient, HttpResponse } from "./http-client";

export interface AuthInterceptorConfig {
  getTenantId?: () => string | null;
  // Only server-side clients still carry a token: in the browser, /api/proxy attaches it from the
  // httpOnly session cookie, so there is nothing to inject here.
  getToken?: () => string | null;
  onUnauthorized?: () => boolean | Promise<boolean>;
  httpClient?: HttpClient;
}

export class AuthInterceptor implements Interceptor {
  private refreshPromise: Promise<boolean> | null = null;
  private isSessionDead = false;

  constructor(private config: AuthInterceptorConfig) {}

  /**
   * One refresh at a time, shared by every waiter, cleared by the refresh itself.
   *
   * The previous version set `isRefreshing = false` in whichever *waiter* resumed first, so a
   * second concurrent 401 could see the flag already cleared and start its own refresh. With a
   * rotating refresh token the second call presents an already-consumed token, the backend
   * rejects it, and the whole session is torn down — a spurious logout under nothing worse than
   * two parallel requests.
   */
  private refresh(): Promise<boolean> {
    if (!this.refreshPromise) {
      this.refreshPromise = Promise.resolve()
        .then(() => this.config.onUnauthorized!())
        .then((ok) => {
          if (!ok) this.isSessionDead = true;
          return ok;
        })
        .catch(() => {
          this.isSessionDead = true;
          return false;
        })
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }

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
    if (this.refreshPromise && !config.url.includes("/auth/refresh") && !config.url.includes("/auth/login")) {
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

    const token = this.config.getToken?.();
    const tenantId = this.config.getTenantId?.();

    config.headers = { ...config.headers };
    if (tenantId) {
      config.headers["X-Tenant"] = tenantId;
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  };

  error = async (error: HttpError): Promise<never | HttpResponse> => {
    const isAuthRoute = error.config?.url.includes("/auth/refresh") || error.config?.url.includes("/auth/login");

    // A 403 means the user is authenticated but not authorized for THIS specific resource — it must
    // NOT end the session. In a multi-role app, non-admins legitimately hit 403 on admin-only
    // endpoints (e.g. an extension worker landing on a hub that also fires admin queries). Logging
    // them out here kicked them straight back to /login the instant they signed in. Let the 403
    // propagate so the calling query fails gracefully (snackbar / PermissionGuard) while the session
    // stays intact. Only 401 (invalid/expired token) drives the refresh/logout flow below.
    if (error.status === 403) {
      throw error;
    }

    if (error.status === 401 && this.config.onUnauthorized && this.config.httpClient && error.config && !isAuthRoute) {
      // If we already know the session is dead, don't attempt another refresh
      if (this.isSessionDead) {
        throw error;
      }

      // Loop guard: a request is refreshed + retried at most ONCE. If a request that was already
      // retried after a refresh still comes back 401, refreshing again would just repeat forever
      // (401 → refresh → retry → 401 → …), pinning the `me` query in a loading state. Instead we
      // mark the session dead and fail so the app redirects to /login.
      if ((error.config as any)._authRetried) {
        this.isSessionDead = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:logout"));
        }
        throw error;
      }

      const refreshed = await this.refresh();

      if (refreshed) {
        // Retry original request (marked so a second 401 won't trigger another refresh — see guard above)
        const retryConfig = { ...error.config, _authRetried: true } as RequestConfig;
        // Strip out the url prefix since httpClient.request will prepend it again
        if (retryConfig.url.startsWith("http")) {
            try {
              const urlObj = new URL(retryConfig.url);
              retryConfig.url = urlObj.pathname + urlObj.search;
            } catch {
              // Keep original url if parsing fails
            }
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
