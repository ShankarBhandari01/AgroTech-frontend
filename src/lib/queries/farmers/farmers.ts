import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QueryConfig, MutationConfig } from "../types";
import { queryKeys } from "../query-keys";
import { Farmer, PaginationQueryParams } from "@/types";
import { getFarmerService } from "../../services/index";
import { CreateFarmerPayload, FarmerFilterParams } from "../../services/farmers-api.service";
import { enqueueSnackbar } from "notistack";
import { ErrorHandler } from "@/lib";

export function useFarmersQuery(
  params: FarmerFilterParams = { page: 1, limit: 5 },
  config?: QueryConfig,
) {
  return useQuery({
    queryKey: [queryKeys.farmers.all, params],
    queryFn: async () => {
      const api = getFarmerService();
      const response = await api.getFarmerPaginations(params);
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

export function useAddFarmerMutation(
  config?: MutationConfig<any, Error, CreateFarmerPayload>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (farmer: CreateFarmerPayload) => {
      const api = getFarmerService();
      return await api.addFarmer(farmer);
    },
    onSuccess: async (data) => {
      enqueueSnackbar("Farmer created successfully", {
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: [queryKeys.farmers.all] });
    },
    onError: (error) => {
      enqueueSnackbar(ErrorHandler.handle(error).message, {
        variant: "error",
      });
    },
    ...config,
  });
}

export function useRunPredictionMutation(
  config?: MutationConfig<any, Error, { farmerId?: string; modelName: string; modelAlias: string }>
) {
  return useMutation({
    mutationFn: async ({ farmerId, modelName, modelAlias }) => {
      const api = getFarmerService();
      const response = await api.runPrediction(farmerId!, modelName, modelAlias);
      return response;
    },
    onError: (error) => {
      enqueueSnackbar(ErrorHandler.handle(error).message, {
        variant: "error",
      });
    },
    ...config,
  });
}
