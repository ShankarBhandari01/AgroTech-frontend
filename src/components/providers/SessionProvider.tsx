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

export default function SessionProvider({
  children,
  accessToken,
  refreshToken,
}: {
  children: React.ReactNode;
  accessToken?: string;
  refreshToken?: string;
}) {
  const [mounted, setMounted] = useState(false);
  
  // Set access & refresh tokens immediately before any rendering or queries happen
  if (typeof window !== 'undefined' && (accessToken || refreshToken) && !getAuthRepository().isAuthenticated()) {
    if (accessToken) {
      getAuthRepository().setTokens(accessToken, refreshToken);
    }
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

    // /activate belongs here for the same reason as the others, and more so: an invite recipient
    // has no session by definition, so bouncing them to /login sends them to a form they have no
    // password for. This guard and AuthGuard's publicRoutes must agree — either one redirecting is
    // enough to make the page unreachable.
    const isPublicPath =
      pathname === "/login" || pathname === "/register" || pathname === "/" || pathname === "/activate";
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
      <div className="flex h-screen w-screen items-center justify-center bg-subtle">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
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
