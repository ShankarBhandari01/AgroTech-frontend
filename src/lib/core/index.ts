/**
 * HTTP Client Factory
 * Implements Factory Pattern with dependency injection
 * creating configured HTTP client instances
 */

import { HttpClient } from "./http-client";
import { AuthInterceptor } from "./auth-interceptor";
import { RetryInterceptor } from "./retry-interceptor";
import { NotificationInterceptor } from "./notification-interceptor";
import { StorageRepository } from "../storage/storage-repository";

export interface HttpClientFactoryConfig {
  baseUrl: string;
  timeout?: number;
  getTenantId?: () => string | null;
  getToken?: () => string | null;
  onUnauthorized?: () => boolean | Promise<boolean>;
  enableRetry?: boolean;
  retryConfig?: any;
}

export function createHttpClient(config: HttpClientFactoryConfig): HttpClient {
  const client = new HttpClient(config.baseUrl, config.timeout);

  if (config.getTenantId || config.getToken || config.onUnauthorized) {
    client.use(
      new AuthInterceptor({
        getTenantId: config.getTenantId,
        getToken: config.getToken,
        onUnauthorized: config.onUnauthorized,
        httpClient: client,
      }),
    );
  }

  // Apply retry interceptor if enabled
  if (config.enableRetry !== false) {
    client.use(new RetryInterceptor({ ...config.retryConfig, httpClient: client }));
  }

  // Apply notification interceptor
  client.use(new NotificationInterceptor());

  return client;
}

export { StorageRepository };
