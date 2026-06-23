import { useNotificationStore } from "./notification.store";

export function useNotify() {
  const add = useNotificationStore((s) => s.add);

  return {
    success: (message: string) => add({ type: "success", message }),

    error: (message: string) => add({ type: "error", message }),

    warning: (message: string) => add({ type: "warning", message }),

    info: (message: string) => add({ type: "info", message }),
  };
}
