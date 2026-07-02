import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@/types";
import { queryKeys } from "@/lib/queries";

export function useCurrentUser() {
  const queryClient = useQueryClient();

  return queryClient.getQueryData<User>(queryKeys.auth.me());
}
