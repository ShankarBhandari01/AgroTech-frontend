/**
 * Unified HTTP Client with Interceptor System
 * Implements DI with extensible interceptor chain
 */

export interface HttpResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

export class HttpError extends Error {
  status?: number;
  code?: string;
  data?: any;
  isRetryable?: boolean;

  constructor(message: string) {
    super(message);
    this.name = "HttpError";
  }
}

export interface Interceptor {
  request?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
  response?: (response: HttpResponse) => HttpResponse | Promise<HttpResponse>;
  error?: (error: HttpError) => never | HttpError | Promise<never | HttpError>;
}

export interface RequestConfig {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  signal?: AbortSignal;
  params?: Record<string, string | number | boolean | undefined>;
}

export class HttpClient {
  private baseUrl: string;
  private defaultTimeout: number;
  private interceptors: Interceptor[] = [];

  constructor(baseUrl: string, defaultTimeout: number = 30000) {
    this.baseUrl = baseUrl;
    this.defaultTimeout = defaultTimeout;
  }

  /**
   * Register interceptor to process requests/responses
   */
  use(interceptor: Interceptor): void {
    this.interceptors.push(interceptor);
  }

  async request<T = any>(config: RequestConfig): Promise<HttpResponse<T>> {
    let finalConfig = { ...config, url: this.baseUrl + config.url };
    finalConfig.headers = {
      "Content-Type": "application/json",
      ...finalConfig.headers,
    };
    finalConfig.timeout = finalConfig.timeout ?? this.defaultTimeout;

    // Process request interceptors
    for (const interceptor of this.interceptors) {
      if (interceptor.request) {
        finalConfig = await interceptor.request(finalConfig);
      }
    }

    try {
      const response = await this.executeRequest<T>(finalConfig);

      // Process response interceptors
      let finalResponse = response;
      for (const interceptor of this.interceptors) {
        if (interceptor.response) {
          finalResponse = await interceptor.response(finalResponse);
        }
      }

      return finalResponse;
    } catch (error) {
      // Process error interceptors
      let finalError = this.normalizeError(error);
      for (const interceptor of this.interceptors) {
        if (interceptor.error) {
          try {
            finalError = await interceptor.error(finalError);
          } catch (e) {
            finalError = this.normalizeError(e);
          }
        }
      }
      throw finalError;
    }
  }

  private async executeRequest<T>(
    config: RequestConfig,
  ): Promise<HttpResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout);
    try {
      const url = new URL(config.url, this.baseUrl);

      url.search = new URLSearchParams(
        Object.entries(config.params ?? {}).reduce(
          (acc, [key, value]) => {
            if (value !== undefined && value !== null) {
              acc[key] = String(value);
            }
            return acc;
          },
          {} as Record<string, string>,
        ),
      ).toString();

      const response = await fetch(url, {
        method: config.method,
        headers: config.headers,
        body: config.body ? JSON.stringify(config.body) : undefined,
        credentials: "include",
        signal: config.signal || controller.signal,
      });

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const error: HttpError = new Error(
          data.message || `HTTP ${response.status}`,
        );
        error.status = response.status;
        error.data = data;
        error.isRetryable = response.status >= 500 || response.status === 408;
        throw error;
      }

      const data = (await response.json()) as T;
      return { data, status: response.status, headers: responseHeaders };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private normalizeError(error: any): HttpError {
    if (error instanceof HttpError) return error;

    const httpError: HttpError = new Error(error?.message || "Unknown error");
    if (error?.status) httpError.status = error.status;
    if (error?.code) httpError.code = error.code;
    if (error?.data) httpError.data = error.data;

    // AbortError means timeout
    if (error?.name === "AbortError") {
      httpError.code = "TIMEOUT";
      httpError.isRetryable = true;
    }

    return httpError;
  }

  // Convenience methods
  get<T = any>(
    url: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: "GET",
      url,
      params,
    });
  }

  post<T = any>(url: string, body?: any): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "POST", url, body });
  }

  put<T = any>(url: string, body?: any): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "PUT", url, body });
  }

  patch<T = any>(url: string, body?: any): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "PATCH", url, body });
  }

  delete<T = any>(url: string): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "DELETE", url });
  }
}
