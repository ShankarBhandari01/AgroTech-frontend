"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useCurrentUser } from "@/lib/queries/login/auth";
import { User } from "@/types";
import { useRouter, usePathname } from "next/navigation";
import { getAuthRepository } from "@/lib/services";
import { Loader2 } from "lucide-react";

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

export default function SessionProvider({ children, accessToken }: { children: React.ReactNode; accessToken?: string }) {
  const [mounted, setMounted] = useState(false);
  
  // Set the access token immediately before any rendering or queries happen
  if (typeof window !== 'undefined' && accessToken && !getAuthRepository().isAuthenticated()) {
    getAuthRepository().setTokens(accessToken);
  }

  const hasToken = typeof window !== 'undefined' ? getAuthRepository().isAuthenticated() : false;

  const { data: user, isLoading, isError } = useCurrentUser({
    enabled: hasToken
  });

  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    const handleForcedLogout = () => {
      getAuthRepository().clearTokens();
      window.location.href = "/login?clear=1";
    };

    window.addEventListener("auth:logout", handleForcedLogout);
    return () => window.removeEventListener("auth:logout", handleForcedLogout);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const isPublicPath = pathname === "/login" || pathname === "/register" || pathname === "/";
    const currentHasToken = getAuthRepository().isAuthenticated();

    if (!isLoading) {
      if (!currentHasToken && !isPublicPath) {
        router.replace("/login");
      } else if (currentHasToken && isPublicPath && user) {
        router.replace("/dashboard");
      }
    }
  }, [user, isLoading, pathname, mounted, router]);

  // Prevent hydration mismatch on initial render
  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-stone-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        </div>
      </div>
    );
  }

  return (
    <SessionContext.Provider
      value={{
        user: user || null,
        isLoading: isLoading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
