import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { getHttpClient } from "@/lib/services";
import { queryKeys } from "../query-keys";

export interface AnimalType {
  id: string;
  name: string;
  /**
   * Tropical livestock units per head. 1 TLU is a 250 kg animal, so cattle are 0.7 and poultry 0.01.
   *
   * It is on the reference row rather than in code because the vulnerability score converts a mixed
   * herd into TLU using it — an animal type without a weight would contribute nothing to a farmer's
   * livestock units, and 200 ducks would score as no livestock at all.
   */
  tluFactor: number;
}

const BASE = '/admin-dashboard/animal-types';

export function useAnimalTypesQuery() {
  return useQuery<AnimalType[], Error>({
    queryKey: queryKeys.animalTypes.list(),
    queryFn: async () => {
      const res = await getHttpClient().get<{ data: AnimalType[] }>(BASE);
      return res.data.data;
    },
    staleTime: 30 * 60 * 1000,
  });
}

export interface PagedAnimalTypes {
  data: AnimalType[];
  page: number;
  limit: number;
  total: number;
}

/** One page, filtered server-side — what the admin screen reads. See useCropsPageQuery. */
export function useAnimalTypesPageQuery(search: string, page: number, limit: number) {
  return useQuery<PagedAnimalTypes, Error>({
    queryKey: [...queryKeys.animalTypes.all, "page", { search, page, limit }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      params.append("page", String(page));
      params.append("limit", String(limit));
      const res = await getHttpClient().get<{ data: PagedAnimalTypes }>(`${BASE}/paged?${params}`);
      return res.data.data;
    },
    placeholderData: (previous) => previous,
  });
}

/** id → name, for rendering a herd that stores type ids. Mirrors useCropLookup. */
export function useAnimalTypeLookup() {
  const { data: types, isLoading, isError } = useAnimalTypesQuery();

  return useMemo(() => {
    const list = types ?? [];
    return {
      animalTypes: list,
      nameById: new Map(list.map((t) => [t.id, t.name])),
      isLoading,
      isError,
    };
  }, [types, isLoading, isError]);
}

export function useCreateAnimalTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; tluFactor: number }) => {
      const res = await getHttpClient().post<{ data: AnimalType }>(BASE, body);
      return res.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.animalTypes.all }),
  });
}

export function useUpdateAnimalTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; name?: string; tluFactor?: number }) => {
      const res = await getHttpClient().patch<{ data: AnimalType }>(`${BASE}/${id}`, body);
      return res.data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.animalTypes.all }),
  });
}

export function useDeleteAnimalTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await getHttpClient().delete(`${BASE}/${id}`); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.animalTypes.all }),
  });
}
