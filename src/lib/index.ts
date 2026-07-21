
/**
 * Lib Index - Main export point
 * Provides public API for all services
 */

// Core exports
export {
  HttpClient,
  type HttpResponse,
  type HttpError,
  type Interceptor,
  type RequestConfig,
} from "./core/http-client";
export {
  ErrorHandler,
  ApiError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ServerError,
  TimeoutError,
  NetworkError,
} from "./core/error-handler";
export {
  AuthInterceptor,
  type AuthInterceptorConfig,
} from "./core/auth-interceptor";
export {
  CacheInterceptor,
  type CacheEntry,
  type CacheConfig,
} from "./core/cache-interceptor";
export { RetryInterceptor, type RetryConfig } from "./core/retry-interceptor";
export { NotificationInterceptor } from "./core/notification-interceptor";
export {
  StorageRepository,
  type StorageConfig,
} from "./storage/storage-repository";
export { createHttpClient, type HttpClientFactoryConfig } from "./core/index";

// Repository exports
export { AuthRepository } from "./repositories/auth-repository";

// Service exports
export { AuthApiService } from "./services/auth-api.service";
export { DashboardApiService } from "./services/dashboard-api.service";
export { FarmerService } from "./services/farmers-api.service";

export {
  initializeServices,
  getHttpClient,
  getStorageRepository,
  getAuthRepository,
  getAuthApiService,
} from "./services/index";

// Validation and utilities
export { loginSchema, type LoginFormValues } from "../validation/login.schema";
export {
  registrationSchema,
  type RegistrationFormValues,
} from "../validation/register.schema";

export {
  cn,
  alertLevelColor,
  alertLevelDot,
  alertLevelBorder,
  interventionLabel,
  interventionIcon,
  formatDate,
  riskScoreColor,
  riskScoreBar,
} from "./utils";
