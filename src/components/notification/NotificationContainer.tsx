
"use client";

import { useEffect } from "react";
import { useNotificationStore } from "@/lib/notifications/notification.store";

export default function NotificationContainer() {
  const { notifications, remove } = useNotificationStore();

  useEffect(() => {
    notifications.forEach((n) => {
      if (n.duration === 0) return;

      const timer = setTimeout(() => {
        remove(n.id);
      }, n.duration || 3000);

      return () => clearTimeout(timer);
    });
  }, [notifications, remove]);

  return (
    <div className="fixed top-4 right-4 space-y-2 z-[9999]">
      {notifications.map((n) => (
        <div
          key={n.id}
          className={`
            px-4 py-3 rounded-lg shadow-lg text-white min-w-[250px]
            ${n.type === "success" ? "bg-green-600" : ""}
            ${n.type === "error" ? "bg-red-600" : ""}
            ${n.type === "warning" ? "bg-yellow-600" : ""}
            ${n.type === "info" ? "bg-blue-600" : ""}
          `}
        >
          <div className="font-semibold text-sm">
            {n.title}
          </div>
          <div className="text-sm opacity-90">
            {n.message}
          </div>
        </div>
      ))}
    </div>
  );
}