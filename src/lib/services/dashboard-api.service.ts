import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import {
  DashboardStatsReports,
  WeatherData,
  DashboardResponse,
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
        DashboardResponse<DashboardStatsReports>
      >("/admin-dashboard/getDashboardStatsReports");
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getWeatherData(regionId?: string): Promise<WeatherReports> {
    try {
      const response = await this.httpClient.get<
        DashboardResponse<WeatherReports>
      >("/admin-dashboard/getWeatherToday");
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCropHealth(): Promise<CropHealthReports> {
    try {
      const response = await this.httpClient.get<
        DashboardResponse<CropHealthReports>
      >("/admin-dashboard/getCropHealths");
      return response.data.reports;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async getActiveAlerts(): Promise<ActiveAlertsReports> {
    try {
      const res = await this.httpClient.get<
        DashboardResponse<ActiveAlertsReports>
      >("/admin-dashboard/getActiveAlerts");
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCurrentIntervention(): Promise<CurrentInterventions> {
    try {
      const res = await this.httpClient.get<
        DashboardResponse<CurrentInterventions>
      >("/admin-dashboard/getCurrentInterventionsData");
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
