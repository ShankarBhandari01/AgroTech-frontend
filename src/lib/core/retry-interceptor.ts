/**
 * Retry Strategy with Exponential Backoff
 * Implements resilience pattern for transient failures
 * can be extended for different retry strategies
 */

import { HttpClient, Interceptor, HttpError } from "./http-client";

export interface RetryConfig {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: HttpError, attempt: number) => boolean;
  httpClient?: HttpClient;
}

export class RetryInterceptor implements Interceptor {
  private maxRetries: number;
  private initialDelayMs: number;
  private maxDelayMs: number;
  private backoffMultiplier: number;
  private shouldRetry: (error: HttpError, attempt: number) => boolean;
  private httpClient: HttpClient | undefined;

  constructor(config: RetryConfig = {}) {
    this.maxRetries = config.maxRetries ?? 4; // changed from 3 to 4 to match provider
    this.initialDelayMs = config.initialDelayMs ?? 1000; // changed to 1s
    this.maxDelayMs = config.maxDelayMs ?? 30000; // max 30s
    this.backoffMultiplier = config.backoffMultiplier ?? 2;
    this.httpClient = config.httpClient;
    
    this.shouldRetry = config.shouldRetry ?? ((error: HttpError) => {
      // Don't retry on unauthorized, not found, bad request, or rate limits
      if ([400, 401, 403, 404, 429].includes(error?.status)) {
        return false;
      }
      return error.isRetryable ?? false;
    });
  }

  error = async (error: HttpError): Promise<any> => {
    if (!this.httpClient || !error.config) {
      throw error;
    }

    // Use a custom property on the config to track attempts
    const configAny = error.config as any;
    const attempts = (configAny._retryCount ?? 0) + 1;
    configAny._retryCount = attempts;

    if (attempts <= this.maxRetries && this.shouldRetry(error, attempts)) {
      const delay = this.calculateDelay(attempts);
      await this.sleep(delay);
      return this.httpClient.request(error.config);
    }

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
}
