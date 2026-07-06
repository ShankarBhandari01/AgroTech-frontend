import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QueryConfig, MutationConfig } from "../types";
import { queryKeys } from "../query-keys";
import { Farmer, PaginationQueryParams } from "@/types";
import { getFarmerService } from "../../services/index";

export function useFarmersQuery(
  { page = 1, limit = 5 }: PaginationQueryParams,
  config?: QueryConfig,
) {
  return useQuery({
    queryKey: [queryKeys.farmers.all, { page, limit }],
    queryFn: async () => {
      const api = getFarmerService();
      const response = await api.getFarmerPaginations({ page, limit });
      const crops = [
        "Maize",
        "Groundnut",
        "Rice",
        "Tomato",
        "Cowpea",
        "Millet",
        "Sesame",
        "Cassava",
        "Vegetables",
        "Pepper",
        "Cocoyam",
      ];
      response.data.forEach((farmer: Farmer) => {
        farmer.crops = crops;
      });
      return response;
    },
    placeholderData: (previousData) => previousData,
    ...config,
  });
}
