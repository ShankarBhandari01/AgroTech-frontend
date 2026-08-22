import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { getDashboardApiService } from "@/lib/services";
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
