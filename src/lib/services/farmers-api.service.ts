import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { FarmerResponsePagination, PaginationQueryParams } from "@/types";

export class FarmerService {
  constructor(private httpClient: HttpClient) {}

  async getFarmerPaginations(
    pagination: PaginationQueryParams,
  ): Promise<FarmerResponsePagination> {
    try {
      const farmerlist = await this.httpClient.get<FarmerResponsePagination>(
        `/farmers/pagination`,
        {
          page: pagination.page,
          limit: pagination.limit,
        },
      );
      return farmerlist.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }
}
