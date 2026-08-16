/**
 * Query Hooks Types
 * Defines common types for all query hooks
 */

import {
  UseQueryOptions,
  UseMutationOptions,
  QueryKey,
} from "@tanstack/react-query";

// Type aliases, not empty interfaces extending them: an interface that adds no members of its own
// is just a rename, and `interface X extends Y {}` is the shape TypeScript can't narrow well.
export type QueryConfig<
  TQueryFnData = any,
  TError = Error,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
> = Omit<
  UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
  "queryKey" | "queryFn" | "select"
>;

export type MutationConfig<
  TData = unknown,
  TError = Error,
  TVariables = void,
> = Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn">;
