/**
 * Query Hooks Types
 * Defines common types for all query hooks
 */

import {
  UseQueryOptions,
  UseMutationOptions,
  QueryKey,
} from "@tanstack/react-query";

export interface QueryConfig<
  TQueryFnData = any,
  TError = Error,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
> extends Omit<
  UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
  "queryKey" | "queryFn" | "select"
> {}

export interface MutationConfig<
  TData = unknown,
  TError = Error,
  TVariables = void,
> extends Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn"> {}
