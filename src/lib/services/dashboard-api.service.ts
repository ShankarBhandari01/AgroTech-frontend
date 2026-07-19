import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import {
  DashboardStatsReports,
  WeatherData,
  ApiResponse,
  WeatherReports,
  CropHealthReports,
  ActiveAlertsReports,
  CurrentInterventions,
} from "@/types";
export class DashboardApiService {
  constructor(private httpClient: HttpClient) {}

  async getDashboardStatsReports(): Promise<DashboardStatsReports> {
    try {
      const response = await this.httpClient.get<
        ApiResponse<DashboardStatsReports, unknown>
      >("/admin-dashboard/getDashboardStatsReports");
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getWeatherData(regionId?: string): Promise<WeatherReports> {
    try {
      const response = await this.httpClient.get<
        ApiResponse<WeatherReports, unknown>
      >("/admin-dashboard/getWeatherToday");
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCropHealth(): Promise<CropHealthReports> {
    try {
      const response = await this.httpClient.get<
        ApiResponse<CropHealthReports, unknown>
      >("/admin-dashboard/getCropHealths");
      return response.data.reports;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async getActiveAlerts(): Promise<ActiveAlertsReports> {
    try {
      const res = await this.httpClient.get<
        ApiResponse<ActiveAlertsReports, unknown>
      >("/admin-dashboard/getActiveAlerts");
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCurrentIntervention(): Promise<CurrentInterventions> {
    try {
      const res = await this.httpClient.get<
        ApiResponse<CurrentInterventions, unknown>
      >("/admin-dashboard/getCurrentInterventionsData");
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getRegions(): Promise<any[]> {
    try {
      const res = await this.httpClient.get<
        ApiResponse<any[], unknown>
      >("/admin-dashboard/getRegions");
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

  async revokeSession(userId: string): Promise<void> {
    try {
      await this.httpClient.delete(`/admin-dashboard/sessions/${userId}`);
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
