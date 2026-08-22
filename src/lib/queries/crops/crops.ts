import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { getDashboardApiService, getHttpClient } from "@/lib/services";
import { QueryConfig } from "../types";
import { queryKeys } from "../query-keys";

export interface Crop {
  id: string;
  name: string;
}

/**
 * The crops reference table, which the backend keys a farm's crops on.
 *
 * This used to be a hardcoded array in farmer-form.model.ts, and the names it held were stored as
 * free text on the farm. That meant a farmer's crops could never be joined to crop-health data,
 * which keys on `crops.id` — so the backend moved farms onto `farm_crops(crop_id)` and this list
 * became the source of truth for what a farmer can be recorded as growing.
 *
 * Cached hard: reference data, identical for every user, changed only by an admin.
 */
export function useCropsQuery(config?: QueryConfig<Crop[], Error>) {
  return useQuery<Crop[], Error>({
    queryKey: queryKeys.crops.list(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getCrops();
    },
    staleTime: 30 * 60 * 1000,
    ...config,
  });
}

/**
 * Name → id and id → name, for the two boundaries that need them: building a farm payload (the form
 * holds names) and hydrating one back for editing.
 *
 * Names are matched case-insensitively and trimmed, the same rule the backend's own backfill used —
 * a draft saved before this change holds whatever spelling was typed, and it should still resolve.
 */
export interface PagedCrops {
  data: Crop[];
  page: number;
  limit: number;
  total: number;
}

/**
 * One page of the catalogue, filtered server-side — what the admin screen reads.
 *
 * Separate from `useCropsQuery`, which fetches everything. That one exists to turn a farm's stored
 * crop ids back into names and is bounded by the catalogue's size; this one is the read that would
 * grow without bound as crops are added, so it is the one that pages. Kept keyed on the filters so
 * changing the search refetches rather than showing the previous term's page under the new label.
 */
export function useCropsPageQuery(search: string, page: number, limit: number) {
  return useQuery<PagedCrops, Error>({
    queryKey: [...queryKeys.crops.all, "page", { search, page, limit }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      params.append("page", String(page));
      params.append("limit", String(limit));
      const res = await getHttpClient().get<{ data: PagedCrops }>(
        `/admin-dashboard/crops/paged?${params}`,
      );
      return res.data.data;
    },
    placeholderData: (previous) => previous,
  });
}

export function useCropLookup() {
  const { data: crops, isLoading, isError } = useCropsQuery();

  return useMemo(() => {
    const list = crops ?? [];
    return {
      crops: list,
      cropNames: list.map((c) => c.name),
      idByName: new Map(list.map((c) => [c.name.trim().toLowerCase(), c.id])),
      nameById: new Map(list.map((c) => [c.id, c.name])),
      isLoading,
      isError,
    };
  }, [crops, isLoading, isError]);
}

/**
 * The three mutations behind the crops admin tab.
 *
 * Each invalidates `queryKeys.crops.list()`, which is the same query the registration picker reads —
 * so adding a crop makes it selectable without a reload, and renaming one re-labels every farm that
 * references it, because farms store the id and the name is resolved from here.
 */
export function useCreateCropMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => getDashboardApiService().createCrop(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.crops.all }),
  });
}

export function useRenameCropMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      getDashboardApiService().renameCrop(id, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.crops.all }),
  });
}

export function useDeleteCropMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => getDashboardApiService().deleteCrop(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.crops.all }),
  });
}
