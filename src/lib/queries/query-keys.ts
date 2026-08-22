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
  // Reference data. The crops list is what turns a farm's cropIds into names and back — it is
  // long-lived and identical for every user, so it is keyed without arguments and cached hard.
  crops: {
    all: ["crops"] as const,
    list: () => [...queryKeys.crops.all, "list"] as const,
  },

  // Keyed on the filters so switching type/state refetches instead of showing the previous
  // filter's page under the new label — the same reason farmers.predictionHistory is.
  productionUnits: {
    all: ["productionUnits"] as const,
    list: (filters: unknown) => [...queryKeys.productionUnits.all, "list", filters] as const,
    detail: (id: string) => [...queryKeys.productionUnits.all, "detail", id] as const,
  },

  animalTypes: {
    all: ["animalTypes"] as const,
    list: () => [...queryKeys.animalTypes.all, "list"] as const,
  },

  farmers: {
    all: ["farmers"] as const,
    // Keyed on the filters too, so switching band/type refetches instead of showing the
    // previous filter's page under the new label.
    predictionHistory: (
      farmerId: string,
      page: number,
      riskBand?: string,
      taskType?: string,
    ) =>
      [...queryKeys.farmers.all, "predictionHistory", { farmerId, page, riskBand, taskType }] as const,
  },

  // The signed-in user's own inbox. `all` is the invalidation handle: a socket
  // message says only "something changed", so both the list and the badge are
  // refetched from the server rather than patched locally.
  notifications: {
    all: ["notifications"] as const,
    list: (unreadOnly: boolean, page: number) =>
      [...queryKeys.notifications.all, "list", { unreadOnly, page }] as const,
    unreadCount: () => [...queryKeys.notifications.all, "unreadCount"] as const,
  },
};
