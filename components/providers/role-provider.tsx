"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Role } from "@/lib/data-store";

export interface RoleProfile {
  name: string;
  email?: string;
  section?: string;
  hostelBlock?: string;
}

interface RoleContextValue {
  role: Role;
  setRole: (role: Role) => void;
  profile: RoleProfile;
  updateProfile: (patch: Partial<RoleProfile>) => void;
}

const defaultProfile: RoleProfile = {
  name: "Guest Student",
  section: "CSE-3",
};

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("student");
  const [profile, setProfile] = useState<RoleProfile>(defaultProfile);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const storedRole = window.localStorage.getItem("campus-role");
      const storedProfile = window.localStorage.getItem("campus-profile");
      if (storedRole) {
        setRole(storedRole as Role);
      }
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile) as RoleProfile;
        setProfile({ ...defaultProfile, ...parsed });
      }
    } catch (error) {
      console.warn("Unable to restore role state", error);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("campus-role", role);
  }, [role]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("campus-profile", JSON.stringify(profile));
  }, [profile]);

  const value = useMemo<RoleContextValue>(
    () => ({
      role,
      setRole,
      profile,
      updateProfile: (patch: Partial<RoleProfile>) =>
        setProfile((prev) => ({ ...prev, ...patch })),
    }),
    [role, profile],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
}
