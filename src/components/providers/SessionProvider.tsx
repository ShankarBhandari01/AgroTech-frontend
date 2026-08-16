"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useCurrentUser } from "@/lib/queries/login/auth";
import { User } from "@/types";
import { usePathname } from "next/navigation";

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

/**
 * Holds the current user for the tree. It no longer receives (or stores) any token: the session
 * lives in an httpOnly cookie and /api/proxy attaches it server-side, so "am I signed in?" is
 * answered by whether GET /auth/me succeeds — not by inspecting a token the page shouldn't have.
 *
 * Redirects deliberately live in ONE place, AuthGuard. This provider used to run its own competing
 * redirect (router.replace) alongside AuthGuard's (window.location), which raced and produced
 * double navigations on every auth transition.
 */
export const PUBLIC_ROUTES = ["/", "/login", "/register", "/activate"];

export default function SessionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  const { data: user, isLoading } = useCurrentUser({ enabled: !isPublic });

  useEffect(() => {
    const handleForcedLogout = () => {
      window.location.href = "/login?clear=1";
    };
    window.addEventListener("auth:logout", handleForcedLogout);
    return () => window.removeEventListener("auth:logout", handleForcedLogout);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        user: user || null,
        // A public page never asks, so it is never "loading" — that's what used to hold the whole
        // landing page behind a full-screen spinner on first paint.
        isLoading: isPublic ? false : isLoading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
