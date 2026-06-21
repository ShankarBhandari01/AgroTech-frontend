/**
 * Query Hooks Factory
 * Reusable utilities for creating consistent query and mutation hooks
 * Reduces boilerplate and ensures consistency across the app
 */

import {
  UseQueryOptions,
  UseInfiniteQueryOptions,
  UseMutationOptions,
} from "@tanstack/react-query";

/**
 * Creates a reusable query hook configuration
 * Usage:
 * const useMyData = createQueryHook(
 *   () => ["myData"],
 *   async () => fetchMyData(),
 *   { retry: 3 }
 * )
 */
export function createQueryConfig<TData, TError = Error>(
  queryKey: () => (string | number)[] | readonly (string | number)[],
  queryFn: () => Promise<TData>,
  defaultConfig?: Omit<UseQueryOptions<TData, TError>, "queryKey" | "queryFn">,
) {
  return { queryKey, queryFn, ...defaultConfig };
}

/**
 * Creates a reusable mutation configuration
 * Usage:
 * const useCreateItem = createMutationConfig(
 *   async (data) => createItem(data),
 *   { onSuccess: () => console.log("Created") }
 * )
 */
export function createMutationConfig<TData, TError = Error, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  defaultConfig?: Omit<
    UseMutationOptions<TData, TError, TVariables>,
    "mutationFn"
  >,
) {
  return { mutationFn, ...defaultConfig };
}
