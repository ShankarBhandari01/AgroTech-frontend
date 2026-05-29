/**
 * Retry Strategy with Exponential Backoff
 * Implements resilience pattern for transient failures
 * Follows Open/Closed Principle - can be extended for different retry strategies
 */

import { Interceptor, HttpError, RequestConfig } from "./http-client";

export interface RetryConfig {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: HttpError, attempt: number) => boolean;
}

export class RetryInterceptor implements Interceptor {
  private maxRetries: number;
  private initialDelayMs: number;
  private maxDelayMs: number;
  private backoffMultiplier: number;
  private shouldRetry: (error: HttpError, attempt: number) => boolean;
  private attemptCounts = new Map<string, number>();

  constructor(config: RetryConfig = {}) {
    this.maxRetries = config.maxRetries ?? 3;
    this.initialDelayMs = config.initialDelayMs ?? 100;
    this.maxDelayMs = config.maxDelayMs ?? 10000;
    this.backoffMultiplier = config.backoffMultiplier ?? 2;
    this.shouldRetry =
      config.shouldRetry ?? ((error: HttpError) => error.isRetryable ?? false);
  }

  error = async (error: HttpError): Promise<never> => {
    const cacheKey = this.getCacheKey();
    const attempts = (this.attemptCounts.get(cacheKey) ?? 0) + 1;

    if (attempts <= this.maxRetries && this.shouldRetry(error, attempts)) {
      this.attemptCounts.set(cacheKey, attempts);
      const delay = this.calculateDelay(attempts);
      await this.sleep(delay);
      throw error; // Rethrow to trigger retry
    }

    this.attemptCounts.delete(cacheKey);
    throw error;
  };

  private calculateDelay(attempt: number): number {
    const exponentialDelay =
      this.initialDelayMs * Math.pow(this.backoffMultiplier, attempt - 1);
    return Math.min(exponentialDelay, this.maxDelayMs);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private getCacheKey(): string {
    return `${Date.now()}-${Math.random()}`;
  }
}
