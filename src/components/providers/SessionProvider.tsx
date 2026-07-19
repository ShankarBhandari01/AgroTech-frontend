"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/queries/login/auth";
import { User } from "@/types";
import { useRouter, usePathname } from "next/navigation";
import { getAuthRepository } from "@/lib/services";

interface SessionContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const SessionContext = createContext<SessionContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
});

export const useSession = () => useContext(SessionContext);

export default function SessionProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, isError } = useCurrentUser();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const isPublicPath = pathname === "/login" || pathname === "/register";
    const hasToken = getAuthRepository().isAuthenticated();

    if (!isLoading) {
      if (!hasToken && !isPublicPath) {
        router.replace("/login");
      } else if (hasToken && isPublicPath && user) {
        router.replace("/dashboard");
      }
    }
  }, [user, isLoading, pathname, mounted, router]);

  return (
    <SessionContext.Provider
      value={{
        user: user || null,
        isLoading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
