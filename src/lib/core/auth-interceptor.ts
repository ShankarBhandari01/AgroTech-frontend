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

  constructor(private config: AuthInterceptorConfig) {}
  request = async (config: RequestConfig): Promise<RequestConfig> => {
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
    if (error.status === 401 && this.config.onUnauthorized && this.config.httpClient && error.config) {
      // Avoid parallel refresh calls
      if (!this.isRefreshing) {
        this.isRefreshing = true;
        this.refreshPromise = Promise.resolve(this.config.onUnauthorized());
      }
      
      const refreshed = await this.refreshPromise;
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
      }
    }
    throw error;
  };
}
