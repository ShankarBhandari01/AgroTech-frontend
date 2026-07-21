/**
 * Centralized Error Handler
 * Provides typed error handling for different error scenarios
 */

import { ApiErrorResponse, HttpError } from "./http-client";

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status?: number,
    public details?: unknown,
  ) {
    super(message);

    this.name = "ApiError";

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends ApiError {
  constructor(
    message: string,
    public fields?: Record<string, string[]>,
  ) {
    super(message, "VALIDATION_ERROR", 400);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message: string = "Unauthorized") {
    super(message, "UNAUTHORIZED", 401);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends ApiError {
  constructor(message: string = "Forbidden") {
    super(message, "FORBIDDEN", 403);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = "Not found") {
    super(message, "NOT_FOUND", 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends ApiError {
  constructor(message: string = "Conflict") {
    super(message, "CONFLICT", 409);
    this.name = "ConflictError";
  }
}

export class ServerError extends ApiError {
  constructor(message: string = "Server error") {
    super(message, "SERVER_ERROR", 500);
    this.name = "ServerError";
  }
}

export class TimeoutError extends ApiError {
  constructor(message: string = "Request timeout") {
    super(message, "TIMEOUT", 408);
    this.name = "TimeoutError";
  }
}

export class NetworkError extends ApiError {
  constructor(message: string = "Network error") {
    super(message, "NETWORK_ERROR");
    this.name = "NetworkError";
  }
}

let isPageUnloading = false;
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    isPageUnloading = true;
  });
}

export class ErrorHandler {
  static handle(error: unknown): ApiError {
    if (typeof window !== "undefined" && isPageUnloading) {
      return new ApiError("Request cancelled due to page navigation", "PAGE_UNLOADING", 499);
    }

    if (error instanceof ApiError) {
      return error;
    }

    if (error instanceof HttpError) {
      const httpError = error as HttpError<ApiErrorResponse>;

      const { status, response } = httpError;

      const message = response?.message ?? httpError.message;
      const details = response?.error?.details;

      switch (status) {
        case 400:
          return new ValidationError(message);

        case 401:
          return new UnauthorizedError(message);

        case 403:
          return new ForbiddenError(message);

        case 404:
          return new NotFoundError(message);

        case 408:
          return new TimeoutError(message);

        case 409:
          return new ConflictError(message);

        case 500:
        case 502:
        case 503:
        case 504:
          return new ServerError(message);

        default:
          return new ApiError(
            message,
            response?.error?.type ?? `HTTP_${status}`,
            status,
            details,
          );
      }
    }

    if (error instanceof Error) {
      if (
        error.name === "NetworkError" ||
        error.message.includes("NetworkError")
      ) {
        return new NetworkError(error.message);
      }

      if (
        error.name === "AbortError" ||
        error.message.toLowerCase().includes("timeout")
      ) {
        return new TimeoutError(error.message);
      }

      return new ApiError(error.message, "UNKNOWN_ERROR");
    }

    return new ApiError("An unknown error occurred", "UNKNOWN_ERROR");
  }

  static isRetryable(error: ApiError): boolean {
    return ["NETWORK_ERROR", "TIMEOUT", "SERVER_ERROR"].includes(error.code);
  }

  static isFatal(error: ApiError): boolean {
    return ["UNAUTHORIZED", "FORBIDDEN"].includes(error.code);
  }
}
