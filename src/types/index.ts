export type FarmerStatus = "Active" | "Inactive";
// farmers Reponse type

export interface FarmerResponsePagination {
  data: Farmer[];
  pagination: Pagination;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Farmer {
  id?: string;
  firstName: string;
  lastName?: string;
  email: string;
  age?: number;
  phone: string;
  state: string;
  farmSize?: string;
  location?: string;
  address?: string;
  lga: string;
  crops?: string[];
  status: FarmerStatus;
  tenantId?: string;
  profilePicture: string;
}
// Auth Types
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  tenantId: string;

  roles: Role[];
  tenant: Tenant;

  createdAt: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export type PermissionDTO = {
  id: string;
  name: string;
  description: string;
};
export interface UserRolesList {
  userId: string;
  roleId: string;
  createdAt: string;
  role: Role;
}
export interface Role {
  id: string;
  name: string;
  description: string;
  tenantId: string;
  rolePermissions: PermissionDTO[];
}
export type Token = {
  accessToken: string;
  refreshToken: string;
};
// Matches the Kotlin backend's actual LoginResponse: {token, refreshToken} — flat, no `tokens`
// wrapper, no `user` object (the full profile lives behind /auth/me, not the login response).
export interface AuthResponse {
  token: string;
  refreshToken: string;
}

export interface AuthError {
  success: false;
  message: string;
  code?: string;
}

// Domain Types
export type AlertLevel = "critical" | "high" | "medium" | "low";
export type CropType =
  | "maize"
  | "wheat"
  | "rice"
  | "sorghum"
  | "cassava"
  | "soybean";

export type InterventionType =
  | "pest_control"
  | "irrigation"
  | "fertilizer"
  | "disease_management"
  | "harvest_advisory"
  | "credit_support";

export interface InterventionName {
  name: string;
  value: number;
  color: string;
}

export interface Region {
  id: string;
  name: string;
  district: string;
  coordinates: { lat: number; lng: number };
  area_hectares: number;
  farmers_count: number;
}

export interface Alert {
  id: string;
  region_id: string;
  region_name: string;
  level: AlertLevel;
  type: InterventionType;
  title: string;
  description: string;
  affected_farmers: number;
  affected_hectares: number;
  crop: CropType;
  issued_at: string;
  expires_at: string;
  status: "active" | "acknowledged" | "resolved";
  assigned_to?: string;
  risk_score: number;
}

export interface WeatherData {
  region_id: string;
  date: string;
  temperature_max: number;
  temperature_min: number;
  rainfall_mm: number;
  humidity_pct: number;
  wind_speed_kmh: number;
  drought_index: number;
  flood_risk: number;
}

export interface CropHealth {
  region_id: string;
  crop: CropType;
  ndvi_score: number; // 0-1
  pest_pressure: number; // 0-100
  disease_incidence: number; // 0-100
  yield_forecast_pct: number; // % of expected
  stage:
    | "planting"
    | "vegetative"
    | "flowering"
    | "grain_fill"
    | "maturity"
    | "harvest";
}

export interface ExtensionWorker {
  id: string;
  name: string;
  region_id: string;
  phone: string;
  email: string;
  active_cases: number;
  specialty: InterventionType[];
}

export interface Intervention {
  id: string;
  alert_id: string;
  worker_id: string;
  worker_name: string;
  region_name: string;
  type: InterventionType;
  status: "pending" | "in_progress" | "completed";
  scheduled_date: string;
  notes: string;
  outcome?: string;
}

export interface DashboardStats {
  total_alerts: number;
  critical_alerts: number;
  active_interventions: number;
  farmers_at_risk: number;
  hectares_at_risk: number;
  alerts_resolved_this_week: number;
  avg_response_time_hours: number;
}

export interface RegisterUserType extends LoginType {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  // UI-facing role selection ('farmer' | 'buyer' | 'admin') — mapped to the backend's
  // `roles: string[]` (role names like "FARMER") in AuthApiService.register(), since the two
  // shapes don't line up 1:1 (the backend has no dedicated "buyer" role yet).
  roleId: string;
  userProfile?: Record<string, any>;
}

export interface LoginType {
  email: string;
  password: string;
  remember?: boolean;
}

export interface DashboardStatsReports {
  dashboardStats: DashboardStats;
  interventionTypeData: InterventionName[];
  alertTrendData: AlertTrendData[];
}

export type NotificationType = "success" | "error" | "warning" | "info";

export interface Notification {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  duration?: number;
}
export interface AlertTrendData {
  date: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

// Matches the Kotlin backend's actual envelope exactly: {success, message, data}. `meta`/
// `timestamp` aren't sent either but are kept optional here since some callers pass them through
// defensively; there used to be a `reports: T` field mirroring an old NestJS shape the backend
// never actually returns — every real caller read it as `data` instead, so it was just a type-level
// footgun (TS let you write `response.data.reports` and it silently compiled to `undefined`).
export interface ApiResponse<T, M = undefined> {
  success: boolean;
  message: string;
  data: T;
  meta?: M;
  timestamp?: string;
}

export interface WeatherReport {
  region_id: string;
  region_name: string;
  date: string;

  temperature_max: number;
  temperature_min: number;

  rainfall_mm: number;
  humidity_pct: number;
  wind_speed_kmh: number;

  drought_index: number;
  flood_risk: number;
}

export interface CropHealthReport {
  region_id: string;
  crop: string;

  ndvi_score: number;
  pest_pressure: number;
  disease_incidence: number;

  yield_forecast_pct: number;

  stage: "germination" | "vegetative" | "flowering" | "grain_fill" | "maturity";
}
export interface CropHealthReports {
  cropHealth: CropHealthReport[];
}

export interface WeatherReports {
  weather: WeatherReport[];
}

export interface ActiveAlertsReports {
  activeAlerts: Alert[];
}

export interface ActiveAlertsView {
  all: Alert[];
  active: Alert[];
  critical: Alert[];
}

export interface CurrentInterventions {
  currentInterventions: Intervention[];
}
export interface PaginationQueryParams {
  page?: number;
  limit?: number;
}
