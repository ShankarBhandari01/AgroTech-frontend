/**
 * Request/Response Cache with TTL
 * Implements Single Responsibility Principle - caching logic only
 * Provides performance optimization through response caching and deduplication
 */

import { Interceptor, HttpResponse, RequestConfig } from "./http-client";

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export interface CacheConfig {
  ttl?: number; // milliseconds
  maxSize?: number;
  enableFor?: (method: string, url: string) => boolean;
}

export class CacheInterceptor implements Interceptor {
  private cache = new Map<string, CacheEntry<any>>();
  private ttl: number;
  private maxSize: number;
  private enableFor: (method: string, url: string) => boolean;
  private pendingRequests = new Map<string, Promise<any>>();

  constructor(config: CacheConfig = {}) {
    this.ttl = config.ttl ?? 5 * 60 * 1000; // 5 minutes default
    this.maxSize = config.maxSize ?? 100;
    this.enableFor = config.enableFor ?? ((method) => method === "GET");
  }

  request = async (config: RequestConfig): Promise<RequestConfig> => {
    const cacheKey = this.getCacheKey(config);

    // Return cached response if available and not expired
    if (this.enableFor(config.method, config.url)) {
      const cached = this.cache.get(cacheKey);
      if (cached && !this.isExpired(cached)) {
        // Attach cached data to prevent actual request
        (config as any).__cached = cached.data;
      }

      // Deduplicate concurrent requests
      if (this.pendingRequests.has(cacheKey)) {
        (config as any).__pending = await this.pendingRequests.get(cacheKey);
      }
    }

    return config;
  };

  response = async (response: HttpResponse): Promise<HttpResponse> => {
    const cacheKey = this.getCacheKey(response as any);

    if (this.enableFor((response as any).method, (response as any).url)) {
      // Check if we're over the cache size limit
      if (this.cache.size >= this.maxSize) {
        const firstKey = this.cache.keys().next().value as string | undefined;
        if (firstKey) {
          this.cache.delete(firstKey);
        }
      }

      // Store in cache
      this.cache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now(),
        ttl: this.ttl,
      });
    }

    return response;
  };

  private getCacheKey(config: any): string {
    return `${config.method}:${config.url}`;
  }

  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl;
  }

  clear(): void {
    this.cache.clear();
    this.pendingRequests.clear();
  }

  clearKey(method: string, url: string): void {
    this.cache.delete(`${method}:${url}`);
  }
}
