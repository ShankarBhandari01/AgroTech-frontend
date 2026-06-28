/**
 * Centralized Error Handler
 * Implements Single Responsibility - error normalization and mapping
 * Provides typed error handling for different error scenarios
 */

import { HttpError } from "./http-client";

export class ApiError extends Error {
  constructor(
    public message: string,
    public code: string,
    public status?: number,
    public data?: any,
  ) {
    super(message);
    this.name = "ApiError";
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

export class ErrorHandler {
  static handle(error: HttpError | Error | unknown): ApiError {
    if (error instanceof ApiError) return error;

    if (
      error instanceof HttpError ||
      (error instanceof Error && "status" in error)
    ) {
      const httpError = error as HttpError;
      const status = httpError.status;

      switch (status) {
        case 400:
          return new ValidationError(
            httpError.message || "Validation failed",
            httpError.data?.fields,
          );
        case 401:
          const message = httpError.data.reason.message;
          return new UnauthorizedError(message);
        case 403:
          return new ForbiddenError(httpError.message);
        case 404:
          return new NotFoundError(httpError.message);
        case 409:
          return new ConflictError(httpError.message);
        case 408:
          return new TimeoutError(httpError.message);
        case 500:
        case 502:
        case 503:
        case 504:
          return new ServerError(
            httpError.message || `Server error (${status})`,
          );
        default:
          if (status && status >= 400) {
            return new ApiError(
              httpError.message || "API error",
              `HTTP_${status}`,
              status,
              httpError.data,
            );
          }
      }
    }

    if (error instanceof Error) {
      if (
        error.message.includes("NetworkError") ||
        error.name === "NetworkError"
      ) {
        return new NetworkError(error.message);
      }
      if (error.message.includes("timeout") || error.name === "AbortError") {
        return new TimeoutError(error.message);
      }
      return new ApiError(error.message, "UNKNOWN_ERROR");
    }

    return new ApiError("An unknown error occurred", "UNKNOWN_ERROR");
  }

  static isRetryable(error: ApiError): boolean {
    return ["TIMEOUT", "NETWORK_ERROR", "SERVER_ERROR"].includes(error.code);
  }

  static isFatalError(error: ApiError): boolean {
    return ["UNAUTHORIZED", "FORBIDDEN", "VALIDATION_ERROR"].includes(
      error.code,
    );
  }
}
