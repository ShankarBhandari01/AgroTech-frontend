/**
 * Query Keys Factory
 * Centralized query key definitions following TanStack Query best practices
 * Using factory pattern for nested key hierarchies
 */

export const queryKeys = {
  // Auth
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },

  alerts: {
    all: ["alerts"] as const,
    list: () => [...queryKeys.alerts.all, "list"] as const,
    detail: (id: string) => [...queryKeys.alerts.all, "detail", id] as const,
  },

  dashboard: {
    all: ["dashboard"] as const,
    stats: () => [...queryKeys.dashboard.all, "stats"] as const,
    weather: () => [...queryKeys.dashboard.all, "weather"] as const,
    crop_heath: () => [...queryKeys.dashboard.all, "cropHealth"] as const,
    current_intervention: () =>
      [...queryKeys.dashboard.all, "currentIntervention"] as const,
  },
  farmers: {
    all: ["farmers"] as const,
  },
};
