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

/**
 * A single land plot. A farmer owns zero-or-more (1:N). Mirrors the backend FarmResponse:
 * `crops` and `farmCoordinates` arrive from the API as JSON *text* and are parsed to arrays by
 * `normalizeFarmer` before reaching components.
 */
/**
 * One production unit as the API returns it — a crop plot, a fish pond or a livestock holding.
 *
 * Mirrors the backend's FarmResponse. Anything missing here is dropped by `normalizeFarm`, which
 * rebuilds the object field by field — which is exactly how a fish unit's whole capture set once
 * vanished on the way into the edit form.
 */
export interface Farm {
  id?: string;
  farmerProfileId?: string;
  regionId?: string;
  farmSize?: string;
  latitude?: number;
  longitude?: number;
  location?: string;
  state?: string;
  lga?: string;
  landTenure?: string;
  farmPhoto?: string;
  /** Server-extracted EXIF GPS of the farm photo, and whether it fell inside the drawn boundary. */
  photoLat?: number | null;
  photoLng?: number | null;
  photoVerified?: boolean | null;
  farmCoordinates?: { lat: number; lng: number }[];
  productionType?: 'CROP' | 'FISH' | 'LIVESTOCK';
  /** Ids into the `crops` reference table. Replaced the old free-text `crops` array. */
  cropIds?: string[];
  fish?: any;
  livestock?: any;
  /** @deprecated The backend stopped sending crop names; kept so a cached response still renders. */
  crops?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Farmer {
  id?: string;
  createdBy?: string;
  firstName: string;
  lastName?: string;
  email: string;
  age?: number;
  phone: string;
  address?: string;
  status: FarmerStatus;
  tenantId?: string;
  profilePicture: string;
  /** All land plots for this farmer (1:N). */
  farms: Farm[];
  // Convenience mirrors of the primary plot (farms[0]) so existing list/table UI keeps working.
  // Prefer reading `farms` directly in new code.
  state?: string;
  farmSize?: string;
  location?: string;
  lga?: string;
  crops?: string[];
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
  /** Memorable per-user reference number, e.g. "FX-FRM-000123" (server-assigned, immutable). */
  referenceNo?: string;

  roles: Role[];
  tenant: Tenant;

  createdAt: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  /** Short branded tenant code that leads user reference numbers, e.g. "FX". */
  code?: string;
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


export type InterventionStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

/**
 * One row of /admin-dashboard/reports/interventions, exactly as the backend sends it
 * (dashboard/dto/response/InterventionItem.kt). camelCase, because nothing in this client
 * converts case — the previous snake_case shape here was inherited from the retired Nest API,
 * and the reports table silently rendered blank columns against it for months.
 *
 * `assignedTo` and `regionName` are resolved server-side; there are no ids to join on here.
 */
export interface InterventionItem {
  id: string;
  title: string;
  assignedTo: string;
  interventionType: string;
  status: InterventionStatus;
  /** The schedule if there is one, else when the row was created — always present. */
  date: string;
  regionName: string | null;
  scheduledDate: string | null;
  notes: string | null;
  outcome: string | null;
}

/**
 * The four severities the backend stores, mirroring contracts/notification/InboxSeverity.kt.
 * The column carries a CHECK constraint on exactly these lowercase strings, so this union is
 * the whole domain — an unknown value means the backend added one and this file is stale.
 */
export type NotificationSeverity = "info" | "success" | "warning" | "critical";

/**
 * One row of GET /notifications, mirroring
 * modules/notifications/dto/response/NotificationResponse.kt field for field.
 *
 * No tenantId or userId: the caller's token decided both, so the server drops them rather than
 * echoing them back. `read` is a derived boolean the server sends alongside `readAt` — use it
 * rather than re-deriving `readAt !== null` at each call site.
 */
export interface NotificationItem {
  id: string;
  eventType: string;
  severity: NotificationSeverity;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

/** GET /notifications/unread-count. An object, not a bare number, so per-severity counts can be added without a breaking change. */
export interface UnreadCountResponse {
  count: number;
}

/** PATCH /notifications/read-all. */
export interface MarkedCountResponse {
  marked: number;
}

/** One row of /admin-dashboard/reports/extension-workers (ExtensionWorkerReportItem.kt). */
export interface ExtensionWorkerReportItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  regionId: string;
  regionName: string;
  activeCases: number;
  specialties: string[];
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

export interface PaginationQueryParams {
  page?: number;
  limit?: number;
}
