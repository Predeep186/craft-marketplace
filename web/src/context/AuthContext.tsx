"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AuthUser,
  clearCachedAuth,
  readCachedAuth,
  writeCachedAuth,
} from "@/lib/authCache";
import { useRole } from "./RoleContext";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  hydrated: boolean;
  isAuthenticated: boolean;
  loginWithSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setRole } = useRole();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const cached = readCachedAuth();
    if (cached) {
      setUser(cached.user);
      setToken(cached.token);
      setRole(cached.user.role);

      // Silently verify cached token against backend
      fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${cached.token}` },
      })
        .then((res) => {
          if (res.status === 401) {
            clearCachedAuth();
            setUser(null);
            setToken(null);
          }
        })
        .catch(() => {
          // Keep cached credentials usable if backend is temporarily restarting
        });
    }
    setHydrated(true);
  }, [setRole]);

  const loginWithSession = (nextToken: string, nextUser: AuthUser) => {
    writeCachedAuth(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setRole(nextUser.role);
  };

  const logout = () => {
    clearCachedAuth();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        hydrated,
        isAuthenticated: Boolean(user && token),
        loginWithSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      token: null,
      hydrated: false,
      isAuthenticated: false,
      loginWithSession: () => {},
      logout: () => {},
    };
  }
  return ctx;
}
