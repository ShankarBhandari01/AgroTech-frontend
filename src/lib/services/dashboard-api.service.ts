import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { DashboardStatsReports, WeatherData } from "@/types";
export class DashboardApiService {
  constructor(private httpClient: HttpClient) {}

  async getDashboardStatsReports(): Promise<DashboardStatsReports> {
    try {
      const response = await this.httpClient.get<DashboardStatsReports>(
        "/admin-dashboard/getDashboardStatsReports",
      );
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getWeatherData(regionId: string): Promise<any> {
    try {
      const response = await this.httpClient.get<any>(
        "/admin-dashboard/getWeatherToday",
      );
      return response.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCropHealth(): Promise<any> {
    try {
      const response = await this.httpClient.get<any>(
        "/admin-dashboard/getCropHealths",
      );
      return response.data.reports;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async getActiveAlerts(): Promise<any> {
    try {
      const res = await this.httpClient.get<any>(
        "/admin-dashboard/getActiveAlerts",
      );
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getCurrentIntervention(): Promise<any> {
    try {
      const res = await this.httpClient.get<any>(
        "/admin-dashboard/getCurrentInterventionsData",
      );
      return res.data.reports;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
