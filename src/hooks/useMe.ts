import { getAuthRepository } from "@/lib/services";
import { User } from "@/types";

export function useCurrentUser(): User | null {
  return getAuthRepository().getUser();
}
