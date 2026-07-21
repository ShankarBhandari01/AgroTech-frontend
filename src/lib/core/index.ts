/**
 * HTTP Client Factory
 * Implements Factory Pattern with dependency injection
 * creating configured HTTP client instances
 */

import { HttpClient } from "./http-client";
import { AuthInterceptor } from "./auth-interceptor";
import { CacheInterceptor } from "./cache-interceptor";
import { RetryInterceptor } from "./retry-interceptor";
import { NotificationInterceptor } from "./notification-interceptor";
import { StorageRepository } from "../storage/storage-repository";

export interface HttpClientFactoryConfig {
  baseUrl: string;
  timeout?: number;
  getTenantId?: () => string | null;
  getToken?: () => string | null;
  onUnauthorized?: () => boolean | Promise<boolean>;
  enableCache?: boolean;
  enableRetry?: boolean;
  cacheConfig?: any;
  retryConfig?: any;
}

export function createHttpClient(config: HttpClientFactoryConfig): HttpClient {
  console.log("base URL:", config.baseUrl);
  const client = new HttpClient(config.baseUrl, config.timeout);

  // Apply auth interceptor if token provider is available
  if (config.getToken) {
    client.use(
      new AuthInterceptor({
        getTenantId: config.getTenantId!,
        getToken: config.getToken,
        onUnauthorized: config.onUnauthorized,
        httpClient: client,
      }),
    );
  }

  // Apply cache interceptor if enabled
  if (config.enableCache !== false) {
    client.use(new CacheInterceptor(config.cacheConfig));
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
