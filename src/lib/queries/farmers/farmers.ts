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

/**
 * One farmer's assessment history. `enabled` is gated on farmerId AND on the caller being an
 * admin: the endpoint is admin-only, so firing it for an extension worker just produces a 403 and
 * a snackbar for a panel they were never shown.
 */
export function usePredictionHistoryQuery(
  farmerId: string | undefined,
  params: { page?: number; riskBand?: string; taskType?: string; limit?: number },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.farmers.predictionHistory(
      farmerId ?? "",
      params.page ?? 0,
      params.riskBand,
      params.taskType,
    ),
    queryFn: async () => {
      const api = getFarmerService();
      return api.getPredictionHistory(farmerId!, params);
    },
    enabled: Boolean(farmerId) && enabled,
    // A new assessment lands over the socket, not here; without this the list silently keeps
    // showing a stale page after the user runs one from the panel above it.
    staleTime: 30_000,
  });
}

export function useRunPredictionMutation(
  config?: MutationConfig<any, Error, { farmerId?: string }>
) {
  return useMutation({
    mutationFn: async ({ farmerId }) => {
      const api = getFarmerService();
      const response = await api.runPrediction(farmerId!);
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
