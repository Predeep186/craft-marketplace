export type AuthRole = "BUYER" | "SELLER" | "ADMIN";

export interface AuthUser {
  id: string;
  phone: string;
  name: string;
  role: AuthRole;
}

export interface CachedAuthSession {
  token: string;
  user: AuthUser;
  savedAt: string;
}

export const AUTH_CACHE_KEY = "craftfully_yours_auth_session";

export function readCachedAuth(): CachedAuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedAuthSession;
    if (!parsed?.token || !parsed?.user?.id || !parsed?.user?.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedAuth(token: string, user: AuthUser): CachedAuthSession {
  const session: CachedAuthSession = {
    token,
    user,
    savedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(session));
      window.localStorage.setItem("craftfully_yours_active_role", user.role);
    } catch {
      // ignore storage quota errors
    }
  }
  return session;
}

export function clearCachedAuth(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(AUTH_CACHE_KEY);
    } catch {
      // ignore
    }
  }
}

export function getActiveUserId(fallbackId: string): string {
  const session = readCachedAuth();
  return session?.user?.id || fallbackId;
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const session = readCachedAuth();
  const base: Record<string, string> = { ...(extra || {}) };
  if (session?.token) {
    base.Authorization = `Bearer ${session.token}`;
  }
  return base;
}
