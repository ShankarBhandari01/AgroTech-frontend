import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse, ExtensionWorkerReportItem, InterventionItem } from "@/types";
import { getFarmerService } from "./index";
import { normalizeFarm } from "./farmers-api.service";
import type { UserActivity } from "../activity/describe-activity";

/**
 * Adapts the backend's flat farmer_profiles row (from /admin-dashboard/farmers/ranked) to the
 * shape the farmers UI consumes: `id` = userId, and the flat fields re-exposed under `profile`
 * (which is what FarmersTable + FarmerProfileModal read). `crops`/`shocksExperienced` come back as
 * JSON strings — parse them to arrays so the UI's `Array.isArray(...)` branches render chips.
 */
function parseJsonArray(v: any): any {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : v;
    } catch {
      return v;
    }
  }
  return v;
}

/**
 * Defensive array unwrap. The backend list endpoints all return ApiResponse `{ success, data: [...] }`,
 * so `body.data` is the array; this also tolerates a bare-array body just in case, and always
 * returns an array (returning undefined from a React Query fn throws).
 */
function pickArray(body: any): any[] {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  return [];
}

function normalizeRankedFarmer(f: any): any {
  if (!f || typeof f !== "object") return f;
  const profile = {
    ...f,
    id: f.userId ?? f.id,
    crops: parseJsonArray(f.crops),
    shocksExperienced: parseJsonArray(f.shocksExperienced),
  };
  return {
    id: f.userId ?? f.id,
    userId: f.userId ?? f.id,
    firstName: f.firstName ?? "",
    lastName: f.lastName ?? "",
    email: f.email ?? "",
    phone: f.phone ?? "",
    address: f.location ?? f.address ?? "",
    vulnerabilityScore: f.vulnerabilityScore,
    verificationStatus: f.verificationStatus,
    profile,
  };
}

/** API origin for building <img> URLs to the file-serve endpoint (mirrors services/index.ts). */
const MEDIA_API_BASE =
  typeof window !== "undefined"
    ? (process.env.NEXT_PUBLIC_API_URL_DEMO || "http://127.0.0.1:8080/api/v1")
    : (process.env.NEXT_PUBLIC_API_URL_DEMO || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8080/api/v1");

/** Result of an upload — `key` is stored on the entity; exif* drive live location verification. */
export interface UploadedMedia {
  key: string;
  contentType: string;
  sizeBytes: number;
  exifLat: number | null;
  exifLng: number | null;
  hasGps: boolean;
  url: string; // relative "/files/{key}"
}

/**
 * Resolve a stored photo value to a loadable <img> src. New values are opaque storage keys served
 * from the API; legacy values are absolute URLs / data URIs (avatars) and pass through unchanged.
 */
export function resolveMediaSrc(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;

  // Served through our own same-origin proxy, which attaches the Authorization header from the
  // httpOnly session cookie. An <img src> can't set headers — that's what used to force
  // `?access_token=` into the URL, putting a live bearer token into browser history, the Referer
  // header, the disk cache and every access log that records query strings. Same-origin means the
  // session cookie is sent automatically, so the image just loads.
  const base = typeof window !== 'undefined' ? '/api/proxy' : MEDIA_API_BASE;
  return `${base}/files/${encodeURIComponent(value)}`;
}

/** Directory stat-card counts. `byRole` is keyed by role name (FARMER, EXTENSION_WORKER, …). */
export interface UserStats {
  total: number;
  active: number;
  disabled: number;
  byRole: Record<string, number>;
  pendingReview: number;
}

export class DashboardApiService {
  constructor(private httpClient: HttpClient) {}

  async getDashboardStatsReports(): Promise<any> {
    try {
      const response = await this.httpClient.get<ApiResponse<any, unknown>>(
        "/admin-dashboard/stats",
      );
      return response.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /** Upload a profile/farm photo (multipart). Returns the storage key + server-extracted EXIF GPS. */
  async uploadMedia(file: File, kind: "PROFILE_PICTURE" | "FARM_PHOTO"): Promise<UploadedMedia> {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await this.httpClient.postForm<ApiResponse<UploadedMedia, unknown>>(
        `/files?kind=${kind}`,
        fd,
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /** Tenant-wide directory counts for the admin stat cards (GET /admin-dashboard/users/stats). */
  async getUserStats(): Promise<UserStats> {
    try {
      const res = await this.httpClient.get<ApiResponse<UserStats, unknown>>(
        "/admin-dashboard/users/stats",
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getWeatherData(regionId?: string): Promise<any> {
    try {
      const response = await this.httpClient.get<ApiResponse<any, unknown>>(
        "/admin-dashboard/weather-today",
      );
      return response.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCropHealth(): Promise<any> {
    try {
      const response = await this.httpClient.get<ApiResponse<any, unknown>>(
        "/admin-dashboard/crop-health",
      );
      return response.data.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * Enqueue a crop-health prediction on the shared ML pipeline (mirrors the farmer runPrediction:
   * POST returns { jobId }, progress arrives over the socket). SCAFFOLD — wire the backend endpoint
   * to whatever the crop-health model exposes; the pipeline plumbing is already generic.
   */
  async runCropHealthPrediction(params: { latitude: number; longitude: number; crop: string; state?: string }): Promise<any> {
    try {
      const response = await this.httpClient.post<ApiResponse<any, unknown>>(
        "/ml/crop-health/predict",
        params,
      );
      return response.data.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async getActiveAlerts(): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(
        "/admin-dashboard/active-alerts",
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCurrentIntervention(): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(
        "/admin-dashboard/interventions",
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * Readiness of the satellite/ML inference backend. Used to pre-check before enabling the
   * "analyze" actions so users aren't allowed to submit a job that will only fail. Returns false
   * (treated as unavailable) on any error — never surfaces backend detail.
   */
  async getMlServiceHealth(): Promise<boolean> {
    try {
      const res = await this.httpClient.get<ApiResponse<{ available: boolean }, unknown>>(
        "/ml/health",
      );
      return res.data?.data?.available === true;
    } catch {
      return false;
    }
  }

  async getRegions(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<
        ApiResponse<any[], unknown>
      >("/admin-dashboard/regions");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getActiveSessions(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/sessions");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getOnlineUsers(): Promise<string[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<string[], unknown>>("/admin-dashboard/online");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async revokeSession(userId: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/sessions/${userId}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // --- User Management ---

  async getTenants(): Promise<{ id: string, name: string }[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/tenants");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getTenantsManage(status?: string, type?: string, page = 1, limit = 10, search?: string): Promise<{ data: any[], pagination: any }> {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.append('status', status);
      if (type && type !== 'all') params.append('type', type);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());
      if (search) params.append('search', search);

      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await this.httpClient.get<any>(`/admin-dashboard/tenants-manage${query}`);
      // ApiResponse<PagedResponse> — unwrap to { data:[], pagination } like getUsers/getRankedFarmers.
      const paged: any = res.data?.data ?? {};
      const total = paged.total ?? 0;
      const lim = paged.limit ?? limit;
      const totalPages = lim > 0 ? Math.ceil(total / lim) : 1;
      return { data: paged.data ?? [], pagination: { page: paged.page ?? page, limit: lim, total, totalPages } };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getTenantById(id: string): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/tenants-manage/${id}`);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createTenant(data: { name: string; slug?: string; type: string }): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/tenants-manage", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateTenant(id: string, data: { name?: string; slug?: string; type?: string }): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/tenants-manage/${id}`, data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateTenantStatus(id: string, status: string): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/tenants-manage/${id}/status`, { status });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async deleteTenant(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/tenants-manage/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getSpecialties(): Promise<{ id: string, name: string, description?: string }[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/specialties");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createRegion(data: any): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/regions", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateRegion(id: string, data: any): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/regions/${id}`, data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async deleteRegion(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/regions/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createSpecialty(data: any): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/specialties", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateSpecialty(id: string, data: any): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/specialties/${id}`, data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async deleteSpecialty(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/specialties/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCrops(): Promise<{ id: string, name: string }[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/crops");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createCrop(name: string): Promise<{ id: string, name: string }> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/crops", { name });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async renameCrop(id: string, name: string): Promise<{ id: string, name: string }> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/crops/${id}`, { name });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // A crop recorded against any farm or crop-health row is refused with a 409 whose message carries
  // the count. That message is the useful part, so it is surfaced rather than replaced.
  async deleteCrop(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/crops/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getUsers(status?: string, role?: string, page = 1, limit = 10, search?: string, sortBy?: string, minRisk?: number, verificationStatus?: string): Promise<{ data: any[], pagination: any }> {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.append('status', status);
      if (role && role !== 'all') params.append('role', role);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());
      if (search) params.append('search', search);
      if (sortBy) params.append('sortBy', sortBy);
      if (minRisk != null) params.append('minRisk', minRisk.toString());
      if (verificationStatus) params.append('verificationStatus', verificationStatus);

      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/users${query}`);
      // Backend shape is ApiResponse{ data: PagedResponse{ data:[], page, limit, total } } — NOT a
      // flat array with a sibling `pagination`. Unwrap the nested PagedResponse and derive the
      // pagination object (incl. totalPages) the page reads.
      const paged: any = res.data?.data ?? {};
      const total = paged.total ?? 0;
      const lim = paged.limit ?? limit;
      const totalPages = lim > 0 ? Math.ceil(total / lim) : 1;
      return { data: paged.data ?? [], pagination: { page: paged.page ?? page, limit: lim, total, totalPages } };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getUserById(id: string): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}`);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /** Full edit-ready view: identity + every role profile (farmer w/ farms, extension, office). */
  async getUserDetail(id: string): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}/detail`);
      const detail = res.data.data;
      // Farms arrive with crops/farmCoordinates as JSON text — parse to arrays so the wizard hydrates.
      if (detail?.farmer?.farms) {
        detail.farmer.farms = detail.farmer.farms.map(normalizeFarm);
      }
      return detail;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * [options.draftId] submits a saved registration draft — the server deletes it in the same
   * transaction, so a stale tab cannot submit it twice.
   *
   * [options.idempotencyKey] is what makes a RETRY safe. This client retries automatically, and a
   * request that timed out after the server committed is indistinguishable from one that failed;
   * without the key the retry creates a second farmer with a second reference number.
   */
  async createUser(
    data: any,
    options?: { draftId?: string | null; idempotencyKey?: string },
  ): Promise<any> {
    try {
      const query = options?.draftId ? `?draftId=${encodeURIComponent(options.draftId)}` : "";
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(
        `/admin-dashboard/users${query}`,
        data,
        options?.idempotencyKey ? { headers: { "Idempotency-Key": options.idempotencyKey } } : undefined,
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateUser(id: string, data: any): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}`, data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateUserStatus(id: string, status: 'active' | 'disabled'): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}/status`, { status });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // ---- Field tracking -------------------------------------------------------------------
  // Worker-facing routes are self-service: the backend takes the user id from the JWT, never from
  // the body, so there is no target to pass and nothing to escalate.

  async startShift(): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/field/shifts/start`, {});
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async stopShift(): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/field/shifts/stop`, {});
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async currentShift(): Promise<any | null> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/field/shifts/current`);
      return res.data.data ?? null;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // Batched on purpose: the device buffers fixes while offline and flushes when it can. Replaying
  // a batch is safe server-side (ON CONFLICT DO NOTHING on user_id + recorded_at), so a lost ack
  // costs a duplicate request, never duplicate data.
  async reportLocations(batch: any[]): Promise<{ received: number; stored: number }> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/field/locations`, { batch });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /** Shift management view: workers with their shifts, paged over workers. */
  async getFieldShifts(params: {
    from?: string; to?: string; openOnly?: boolean; minMinutes?: number;
    search?: string; page?: number; limit?: number;
  } = {}): Promise<{ data: any[]; page: number; limit: number; total: number }> {
    try {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      });
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/field/shifts${suffix}`);
      return res.data.data ?? { data: [], page: 1, limit: 20, total: 0 };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getLiveFieldPositions(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/field/live`);
      return res.data.data ?? [];
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getWorkerTrail(userId: string, from?: string, to?: string): Promise<any[]> {
    try {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(
        `/admin-dashboard/field/workers/${userId}/trail${suffix}`,
      );
      return res.data.data ?? [];
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // Enriched presence for the Online tab. The bare /online endpoint stays as-is — the directory's
  // green dot does onlineUsers.includes(id) and only needs ids.
  async getOnlineUserDetails(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/online/users`);
      return res.data.data ?? [];
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // Its own route, not a `password` field on updateUser: the backend's UpdateUserRequest has no
  // such field, so sending one there is silently dropped by Jackson and the reset reports success
  // while changing nothing. This endpoint also revokes the target user's sessions server-side.
  async resetUserPassword(id: string, newPassword: string): Promise<void> {
    try {
      await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}/password`, { newPassword });
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /** Re-issues the activation invite. Any earlier link stops working server-side. */
  async resendInvite(id: string): Promise<void> {
    try {
      await this.httpClient.post<ApiResponse<any, unknown>>(`/admin-dashboard/users/${id}/resend-invite`, {});
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async deleteUser(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/users/${id}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // RolesController is mounted at /admin-dashboard on the backend, matching Nest's real route
  // (an earlier pass had this pointed at a bare /roles to match a since-fixed backend bug —
  // /roles was never Nest's actual contract).
  async getRoles(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<any>(`/admin-dashboard/roles`);
      return pickArray(res.data);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getModules(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<any>("/admin-dashboard/modules");
      return pickArray(res.data);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createModule(data: { name: string; description?: string }): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/modules", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getPermissions(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<any>(`/admin-dashboard/permissions`);
      return pickArray(res.data);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createPermission(name: string, description: string): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/admin-dashboard/permissions`, { name, description });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createRole(data: { name: string; description?: string }): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/admin-dashboard/roles`, data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // Backend's AssignPermissionsRequest expects a plural `permissionIds: string[]` array, not a
  // single `permissionId` — wrapped here as a single-element array.
  async assignPermissionToRole(roleId: string, permissionId: string): Promise<void> {
    try {
      // Idempotency-Key so a retried/duplicated assign is safe to replay. The backend is ALSO
      // idempotent server-side (INSERT ... ON CONFLICT DO NOTHING), so a repeat is a no-op either way.
      const idempotencyKey =
        (globalThis.crypto?.randomUUID?.() ?? `${roleId}:${permissionId}:${Date.now()}`);
      await this.httpClient.post(
        `/admin-dashboard/roles/${roleId}/permissions`,
        { permissionIds: [permissionId] },
        { headers: { "Idempotency-Key": idempotencyKey } },
      );
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async revokePermissionFromRole(roleId: string, permissionId: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/roles/${roleId}/permissions/${permissionId}`,);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // --- Settings ---
  // Real route is /admin-dashboard/settings (DashboardController.kt) — /tenant/settings doesn't
  // exist on the backend.

  async getSettings(): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>("/admin-dashboard/settings");
      return res.data.data || {};
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async updateSettings(data: any): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>("/admin-dashboard/settings", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // --- Farmers ---

  async getRankedFarmers(lga?: string, status?: string, page = 1, limit = 10, isHighRisk?: boolean, createdBy?: string): Promise<{ data: any[], pagination: any }> {
    const farmerService = getFarmerService();
    const res = await farmerService.getFarmerPaginations({
      lga,
      verificationStatus: status,
      page,
      limit,
      isHighRisk,
      createdBy,
    });
    return {
      data: res.data,
      pagination: res.meta,
    };
  }

  async reviewFarmer(id: string, status: 'APPROVED' | 'REJECTED', reason?: string): Promise<any> {
    try {
      const res = await this.httpClient.patch<ApiResponse<any, unknown>>(`/admin-dashboard/farmers/${id}/review`, { status, reason });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // --- Audit & Activity Logs ---

  async getAuditLogs(params: { page?: number; limit?: number; userId?: string; actionType?: string; entityType?: string } = {}): Promise<{ data: UserActivity[]; pagination: any }> {
    try {
      const query = new URLSearchParams();
      if (params.page) query.append('page', params.page.toString());
      if (params.limit) query.append('limit', params.limit.toString());
      if (params.userId) query.append('userId', params.userId);
      // actionType/entityType, not action/resource: those matched the HTTP verb and the full
      // request path, so every filtered view came back empty rather than merely wrong.
      if (params.actionType) query.append('actionType', params.actionType);
      if (params.entityType) query.append('entityType', params.entityType);

      const res = await this.httpClient.get<any>(`/admin-dashboard/audit-logs?${query.toString()}`);
      // Backend returns ApiResponse{ data: PagedResponse{ data:[], page, limit, total } } — the
      // audit tab does `logs.map(...)`, so `data` MUST be the inner array (previously it got the
      // whole paged object and crashed with "logs.map is not a function").
      const paged: any = res.data?.data ?? {};
      const total = paged.total ?? 0;
      const lim = paged.limit ?? (params.limit ?? 10);
      const totalPages = lim > 0 ? Math.ceil(total / lim) : 1;
      return {
        data: Array.isArray(paged) ? paged : (paged.data ?? []),
        pagination: { page: paged.page ?? (params.page ?? 1), limit: lim, total, totalPages },
      };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getUserActivity(userId: string, limit = 20): Promise<UserActivity[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<UserActivity[], unknown>>(`/admin-dashboard/users/${userId}/activity?limit=${limit}`);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getReportSummary(): Promise<any> {
    try {
      const res = await this.httpClient.get<ApiResponse<any, unknown>>("/admin-dashboard/reports/summary");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getInterventionsReport(): Promise<InterventionItem[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<InterventionItem[], unknown>>("/admin-dashboard/reports/interventions");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getExtensionWorkersReport(): Promise<ExtensionWorkerReportItem[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<ExtensionWorkerReportItem[], unknown>>("/admin-dashboard/reports/extension-workers");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async exportReport(type: string = 'pdf'): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/reports/export", { type });
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async createIntervention(data: {
    title: string;
    regionId?: string;
    extensionWorkerId?: string;
    type: string;
    status?: string;
    scheduledDate?: string;
    notes?: string;
    outcome?: string;
  }): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>("/admin-dashboard/interventions", data);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  // --- ML Early Warning & Disease Prediction ---

  async predictFarmer(farmerId: string, modelName?: string, modelAlias?: string): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/ml/farmers/${farmerId}/predict`, { modelName, modelAlias });
      return res.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async predictColdstartCoordinates(data: {
    latitude: number;
    longitude: number;
    state?: string;
    cropType?: string;
    farmSize?: number;
  }): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/ml/coldstart/predict`, data);
      return res.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
