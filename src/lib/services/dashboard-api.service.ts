import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse } from "@/types";
export class DashboardApiService {
  constructor(private httpClient: HttpClient) {}

  // These five previously called stale NestJS-style paths (/admin-dashboard/getDashboardStatsReports
  // etc.) and read a `.reports` envelope field the Kotlin backend never sends — real routes and
  // response shapes below match DashboardController.kt exactly. Kotlin's DashboardStats/
  // TodayWeatherSummary/CropHealthMetrics/ActiveAlertItem[]/InterventionItem[] shapes differ from
  // this file's DashboardStatsReports/WeatherReports/etc. wrapper types (those were built against
  // Nest's response shape) — returned as `any` here until the frontend types are updated to match;
  // callers should be re-checked against the real field names (see the usecase files under
  // agri-saas-kotlin-backend/.../modules/dashboard/usecase/).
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
      return res.data;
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

  async getUsers(status?: string, page = 1, limit = 10, search?: string): Promise<{ data: any[], pagination: any }> {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.append('status', status);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());
      if (search) params.append('search', search);

      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await this.httpClient.get<ApiResponse<any, unknown>>(`/admin-dashboard/users${query}`);
      return { data: res.data.data, pagination: (res.data as any).pagination };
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

  async createUser(data: any): Promise<any> {
    try {
      const res = await this.httpClient.post<ApiResponse<any, unknown>>(`/admin-dashboard/users`, data);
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
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/roles`);
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getModules(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/modules");
      return res.data.data;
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
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/permissions`);
      return res.data.data;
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
      await this.httpClient.post(`/admin-dashboard/roles/${roleId}/permissions`, { permissionIds: [permissionId] });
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

  async getRankedFarmers(lga?: string, status?: string, page = 1, limit = 10, isHighRisk?: boolean): Promise<{ data: any[], pagination: any }> {
    try {
      const params = new URLSearchParams();
      if (lga) params.append('lga', lga);
      if (status) params.append('status', status);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());
      if (isHighRisk) params.append('isHighRisk', 'true');

      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/farmers/ranked${query}`);
  
      return { data: res.data.data, pagination: (res.data as any).pagination };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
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

  async getAuditLogs(params: { page?: number; limit?: number; userId?: string; action?: string; resource?: string } = {}): Promise<{ data: any[]; pagination: any }> {
    try {
      const query = new URLSearchParams();
      if (params.page) query.append('page', params.page.toString());
      if (params.limit) query.append('limit', params.limit.toString());
      if (params.userId) query.append('userId', params.userId);
      if (params.action) query.append('action', params.action);
      if (params.resource) query.append('resource', params.resource);

      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/audit-logs?${query.toString()}`);
      return {
        data: res.data.data,
        pagination: (res.data as any).pagination,
      };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getUserActivity(userId: string, limit = 20): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>(`/admin-dashboard/users/${userId}/activity?limit=${limit}`);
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

  async getInterventionsReport(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/reports/interventions");
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getExtensionWorkersReport(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<any[], unknown>>("/admin-dashboard/reports/extension-workers");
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
