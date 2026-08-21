import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRegistrationDraftsApiService } from "@/lib/services";
import type {
  RegistrationDraft,
  RegistrationDraftSummary,
} from "@/lib/services/registration-drafts-api.service";

export const registrationDraftKeys = {
  all: ["registration-drafts"] as const,
  detail: (id: string) => ["registration-drafts", id] as const,
};

/** The caller's own unfinished registrations, most recently edited first. */
export function useRegistrationDraftsQuery(options?: { enabled?: boolean }) {
  return useQuery<RegistrationDraftSummary[]>({
    queryKey: registrationDraftKeys.all,
    queryFn: () => getRegistrationDraftsApiService().list(),
    enabled: options?.enabled ?? true,
    // A draft's "last edited" is only interesting to the second; refetching on focus keeps the
    // count honest when the same person has the form open in another tab.
    staleTime: 30_000,
  });
}

export function useRegistrationDraftQuery(id: string | null) {
  return useQuery<RegistrationDraft>({
    queryKey: registrationDraftKeys.detail(id ?? ""),
    queryFn: () => getRegistrationDraftsApiService().get(id as string),
    enabled: Boolean(id),
  });
}

export function useDiscardDraftMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => getRegistrationDraftsApiService().discard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: registrationDraftKeys.all });
    },
  });
}

/**
 * No mutation hook for create/save on purpose.
 *
 * Autosave is driven by a debounce inside the composer, not by a user action, and it has to carry
 * the version it last saw — state react-query would have to be told about on every keystroke.
 * `useRegistrationDraftAutosave` owns that directly; the drafts LIST is what gets invalidated when
 * a save lands, which is what these hooks are for.
 */
