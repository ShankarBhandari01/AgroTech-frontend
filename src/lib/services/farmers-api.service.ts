import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import {
  ApiResponse,
  Farmer,
  FarmerResponsePagination,
  Pagination,
  PaginationQueryParams,
} from "@/types";

export class FarmerService {
  constructor(private httpClient: HttpClient) {}

  async getFarmerPaginations(
    pagination: PaginationQueryParams,
  ): Promise<ApiResponse<Farmer[], Pagination>> {
    try {
      const farmerlist = await this.httpClient.get<
        ApiResponse<Farmer[], Pagination>
      >(`/farmers/pagination`, {
        page: pagination.page,
        limit: pagination.limit,
      });
      return farmerlist.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async addFarmer(farmer: Farmer): Promise<ApiResponse<Farmer>> {
    try {
      const response = await this.httpClient.post<ApiResponse<Farmer>>(
        "/farmers",
        farmer,
      );
      return response.data;
    } catch (error:any) {
      throw ErrorHandler.handle(error);
    }
  }

  async runPrediction(farmerId: string, modelName: string, modelAlias: string): Promise<any> {
    try {
      const response = await this.httpClient.post<any>(
        `/ml/farmers/${farmerId}/predict`,
        { modelName, modelAlias }
      );
      return response.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
