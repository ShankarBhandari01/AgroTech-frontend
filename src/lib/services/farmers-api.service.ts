import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse, Farmer, Pagination, PaginationQueryParams } from "@/types";

// Matches the backend's CreateFarmerRequest (FarmerService.kt): firstName/lastName/email/phone/
// password required, profile fields nested under `profile` (not flat, not `userProfile` — that
// field name is specific to /auth/register's RegisterUserRequest, a different endpoint).
export interface CreateFarmerPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  password: string;
  profile?: Record<string, any>;
}

export class FarmerService {
  constructor(private httpClient: HttpClient) {}

  async getFarmerPaginations(
    pagination: PaginationQueryParams,
  ): Promise<{ data: Farmer[]; meta: Pagination }> {
    try {
      // Backend's actual shape is {success, message, data: {data: Farmer[], page, limit, total}}
      // — no totalPages/hasNextPage/hasPreviousPage (those are computed below to match what the
      // farmers list page actually reads off `meta`).
      const res = await this.httpClient.get<
        ApiResponse<{ data: Farmer[]; page: number; limit: number; total: number }>
      >(`/farmers/pagination`, {
        page: pagination.page,
        limit: pagination.limit,
      });
      const { data, page, limit, total } = res.data.data;
      const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;
      return {
        data,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async addFarmer(farmer: CreateFarmerPayload): Promise<any> {
    try {
      const response = await this.httpClient.post<ApiResponse<any>>(
        "/farmers",
        farmer,
      );
      return response.data.data;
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
