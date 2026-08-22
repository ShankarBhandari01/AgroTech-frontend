import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getHttpClient } from "@/lib/services";
import { queryKeys } from "../query-keys";

export type ProductionType = 'CROP' | 'FISH' | 'LIVESTOCK';

/** One row of the admin list — mirrors the backend's ProductionUnitRow field for field. */
export interface ProductionUnitRow {
  id: string;
  productionType: ProductionType;
  farmerProfileId: string;
  farmerName: string | null;
  state: string | null;
  lga: string | null;
  location: string | null;
  farmSize: string | null;
  photoVerified: boolean | null;
  /** What the unit holds, in one line — built server-side to avoid an N+1 over four child tables. */
  summary: string | null;
}

export interface ProductionUnitFilters {
  type?: ProductionType;
  state?: string;
  lga?: string;
  search?: string;
  page: number;
  limit: number;
}

interface PagedProductionUnits {
  data: ProductionUnitRow[];
  page: number;
  limit: number;
  total: number;
}

const BASE = '/admin-dashboard/production-units';

export function useProductionUnitsQuery(filters: ProductionUnitFilters, enabled = true) {
  return useQuery<PagedProductionUnits, Error>({
    queryKey: queryKeys.productionUnits.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      if (filters.state) params.append('state', filters.state);
      if (filters.lga) params.append('lga', filters.lga);
      if (filters.search) params.append('search', filters.search);
      params.append('page', String(filters.page));
      params.append('limit', String(filters.limit));

      const res = await getHttpClient().get<{ data: PagedProductionUnits }>(`${BASE}?${params}`);
      return res.data.data;
    },
    // Keeps the previous page on screen while the next loads, instead of flashing an empty table.
    placeholderData: (previous) => previous,
    enabled,
  });
}

/** One unit with everything captured about it — the detail panel's source. */
export function useProductionUnitQuery(id: string | null) {
  return useQuery<any, Error>({
    queryKey: queryKeys.productionUnits.detail(id ?? ''),
    queryFn: async () => {
      const res = await getHttpClient().get<{ data: any }>(`${BASE}/${id}`);
      return res.data.data;
    },
    enabled: !!id,
  });
}

export function useUpdateProductionUnitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: unknown }) => {
      const res = await getHttpClient().patch<{ data: any }>(`${BASE}/${id}`, body);
      return res.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.productionUnits.all }),
  });
}

export function useDeleteProductionUnitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await getHttpClient().delete(`${BASE}/${id}`); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.productionUnits.all }),
  });
}
