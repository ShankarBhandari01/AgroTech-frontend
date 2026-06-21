/**
 * Query Hooks Types
 * Defines common types for all query hooks
 */

import { UseQueryOptions, UseMutationOptions } from "@tanstack/react-query";

export interface QueryConfig<TData = unknown, TError = Error> extends Omit<
  UseQueryOptions<TData, TError>,
  "queryKey" | "queryFn"
> {}

export interface MutationConfig<
  TData = unknown,
  TError = Error,
  TVariables = void,
> extends Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn"> {}
