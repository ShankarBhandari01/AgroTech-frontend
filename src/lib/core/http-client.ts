/**
 * Unified HTTP Client with Interceptor System
 * Implements DI with extensible interceptor chain
 */

export interface HttpResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
  config: RequestConfig;
}
export interface ApiErrorDetails {
  code: number;
  type: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: ApiErrorDetails;
  timestamp: string;
}

export class HttpError<T = unknown> extends Error {
  status: number;
  code?: string;
  response?: T;
  isRetryable: boolean;
  config?: RequestConfig;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
      response?: T;
      isRetryable?: boolean;
      config?: RequestConfig;
    },
  ) {
    super(message);

    this.name = "HttpError";

    this.status = options?.status ?? 500;
    this.code = options?.code;
    this.response = options?.response;
    this.isRetryable = options?.isRetryable ?? false;
    this.config = options?.config;

    Object.setPrototypeOf(this, HttpError.prototype);
  }
}

export interface Interceptor {
  request?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
  response?: (response: HttpResponse) => HttpResponse | Promise<HttpResponse>;
  error?: (
    error: HttpError,
  ) =>
    | never
    | HttpError
    | HttpResponse
    | Promise<never | HttpError | HttpResponse>;
}

export interface RequestConfig {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  signal?: AbortSignal;
  params?: Record<string, string | number | boolean | undefined>;
  keepalive?: boolean;
}

export class HttpClient {
  private baseUrl: string;
  private defaultTimeout: number;
  private interceptors: Interceptor[] = [];

  constructor(baseUrl?: string, defaultTimeout: number = 30000) {
    this.baseUrl = (baseUrl && baseUrl !== "undefined")
      ? baseUrl
      : (process.env.NEXT_PUBLIC_API_URL_DEMO || "http://127.0.0.1:8080/api/v1");
    this.defaultTimeout = defaultTimeout;
  }

  /**
   * Register interceptor to process requests/responses
   */
  use(interceptor: Interceptor): void {
    this.interceptors.push(interceptor);
  }

  async request<T = any>(config: RequestConfig): Promise<HttpResponse<T>> {
    const isAbsoluteUrl =
      config.url.startsWith("http://") || config.url.startsWith("https://");
    // Retry logic (RetryInterceptor, auth-interceptor's 401-refresh-and-retry) re-submits the
    // SAME config object it got back on error — which already has the base prepended from the
    // first attempt. Without this check, every retry prepends baseUrl again on top of a url that
    // already has it, so a request to "/auth/me" becomes "/api/proxy/auth/me", then on retry
    // "/api/proxy/api/proxy/auth/me", then "/api/proxy/api/proxy/api/proxy/auth/me" — a growing,
    // never-resolving path that always 404s against the real proxy route (confirmed live: this
    // is exactly the doubling pattern seen in the dev server log).
    const alreadyPrefixed =
      !isAbsoluteUrl &&
      this.baseUrl.length > 0 &&
      (config.url === this.baseUrl || config.url.startsWith(this.baseUrl + "/"));

    let finalConfig = {
      ...config,
      url: isAbsoluteUrl || alreadyPrefixed ? config.url : this.baseUrl + config.url,
    };

    // FormData sets its own multipart Content-Type (with boundary) — never override it with JSON.
    if (finalConfig.body != null && !(finalConfig.body instanceof FormData)) {
      finalConfig.headers = {
        "Content-Type": "application/json",
        ...finalConfig.headers,
      };
    }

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
      let finalError: HttpError | HttpResponse = this.normalizeError(
        error,
        finalConfig,
      );
      for (const interceptor of this.interceptors) {
        if (interceptor.error && finalError instanceof HttpError) {
          try {
            finalError = await interceptor.error(finalError);
          } catch (e) {
            finalError = this.normalizeError(e, finalConfig);
          }
        }
      }

      if (!(finalError instanceof HttpError)) {
        return finalError as HttpResponse<T>;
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
      // The WHATWG URL constructor's base argument must itself be an absolute URL — always has
      // been, in every environment, browser or server. That held as long as `this.baseUrl` was
      // the backend's own absolute origin. Now that client-side services route through the
      // relative `/api/proxy` (so the browser never sees the real backend's address), config.url
      // is just a path like "/api/proxy/farmers" with no absolute base to resolve against, and
      // `new URL(config.url, this.baseUrl)` throws "Invalid base URL" on every request. If
      // config.url is already absolute (baseUrl itself was absolute, e.g. server-side clients
      // that call the backend directly), parse it as-is; otherwise resolve against the current
      // page's origin, which is only ever reachable for a relative baseUrl in a browser context.
      let url: URL;
      try {
        if (/^https?:\/\//i.test(config.url)) {
          url = new URL(config.url);
        } else {
          const defaultBase =
            typeof window !== "undefined"
              ? window.location.origin
              : (process.env.NEXT_PUBLIC_API_URL_DEMO || process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:8080/api/v1");
          const cleanPath = config.url.startsWith("/") ? config.url : `/${config.url}`;
          url = new URL(cleanPath, defaultBase);
        }
      } catch {
        const cleanPath = config.url.startsWith("/") ? config.url : `/${config.url}`;
        url = new URL(cleanPath, "http://127.0.0.1:8080/api/v1");
      }

      if (config.params) {
        Object.entries(config.params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            url.searchParams.append(key, String(value));
          }
        });
      }

      const response = await fetch(url, {
        method: config.method,
        headers: config.headers,
        body: config.body
          ? (config.body instanceof FormData ? config.body : JSON.stringify(config.body))
          : undefined,
        // Authentication uses both an in-memory Bearer token and httpOnly cookies for refresh.
        credentials: "include",
        keepalive: config.keepalive,
        signal: config.signal ?? controller.signal,
      });

      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      const payload = await response.json().catch(() => undefined);

      if (!response.ok) {
        throw new HttpError(payload?.message ?? `HTTP ${response.status}`, {
          status: response.status,
          response: payload,
          isRetryable: response.status >= 500 || response.status === 408,
          config,
        });
      }

      return {
        data: payload as T,
        status: response.status,
        headers,
        config,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private normalizeError(error: unknown, config?: RequestConfig): HttpError {
    if (error instanceof HttpError) {
      if (!error.config && config) error.config = config;
      return error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      return new HttpError("Request timeout", {
        status: 408,
        code: "TIMEOUT",
        isRetryable: true,
        config,
      });
    }

    if (error instanceof Error) {
      return new HttpError(error.message, {
        code: error.name,
        config,
      });
    }

    return new HttpError("Unknown error", { config });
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

  post<T = any>(
    url: string,
    body?: any,
    options?: Pick<RequestConfig, "keepalive" | "headers">,
  ): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "POST", url, body, ...options });
  }

  /** Multipart POST: pass a FormData body through untouched (no JSON stringify, no Content-Type
   *  override) while keeping the auth/tenant interceptors. Used for file uploads. */
  postForm<T = any>(url: string, formData: FormData): Promise<HttpResponse<T>> {
    return this.request<T>({ method: "POST", url, body: formData });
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
