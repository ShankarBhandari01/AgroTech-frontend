/**
 * Authentication Interceptor
 * Implements token management in requests
 * Provides token injection and 401 error handling
 */

import { Interceptor, HttpError, RequestConfig } from "./http-client";

export interface AuthInterceptorConfig {
  getTenantId: () => string | null;
  getToken: () => string | null;
  onUnauthorized?: () => void | Promise<void>;
}

export class AuthInterceptor implements Interceptor {
  constructor(private config: AuthInterceptorConfig) {}
  request = async (config: RequestConfig): Promise<RequestConfig> => {
    const token = this.config.getToken();
    const tenantId = this.config.getTenantId();
    if (token) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
        "X-Tenant": tenantId!,
      };
    }
    return config;
  };

  error = async (error: HttpError): Promise<never> => {
    if (error.status === 401) {
      await this.config.onUnauthorized?.();
    }
    throw error;
  };
}
