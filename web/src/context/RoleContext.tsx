"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type UserRole = "BUYER" | "SELLER" | "ADMIN";

export interface RoleMeta {
  role: UserRole;
  label: string;
  shortLabel: string;
  workspace: string;
  accountName: string;
  homePath: string;
  pillClass: string;
  dotClass: string;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  BUYER: {
    role: "BUYER",
    label: "Buyer",
    shortLabel: "Buyer",
    workspace: "Shopper Storefront",
    accountName: "Buyer Account",
    homePath: "/",
    pillClass: "border-[#E6DDD0] bg-white text-[#1F1915] hover:border-[#B5492B]/40",
    dotClass: "bg-[#B5492B]",
  },
  SELLER: {
    role: "SELLER",
    label: "Artisan Studio",
    shortLabel: "Seller",
    workspace: "Seller Studio",
    accountName: "Verified Artisan Studio",
    homePath: "/studio",
    pillClass: "border-[#1E4D3B]/30 bg-[#EEF6F2] text-[#1E4D3B] hover:border-[#1E4D3B]",
    dotClass: "bg-[#1E4D3B]",
  },
  ADMIN: {
    role: "ADMIN",
    label: "Admin",
    shortLabel: "Admin",
    workspace: "Operations & Mediation",
    accountName: "Platform Admin",
    homePath: "/admin",
    pillClass: "border-[#1F1915]/25 bg-[#1F1915] text-[#FAF6F0] hover:bg-[#352C26]",
    dotClass: "bg-[#E6A47E]",
  },
};

interface RoleContextValue {
  role: UserRole;
  meta: RoleMeta;
  setRole: (role: UserRole) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);
const STORAGE_KEY = "craftfully_yours_active_role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>("BUYER");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "BUYER" || saved === "SELLER" || saved === "ADMIN") {
        setRoleState(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const setRole = (next: UserRole) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  return (
    <RoleContext.Provider value={{ role, meta: ROLE_META[role], setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    return {
      role: "BUYER",
      meta: ROLE_META.BUYER,
      setRole: () => {},
    };
  }
  return ctx;
}
