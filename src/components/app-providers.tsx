"use client";

import { createContext, useContext } from "react";
import type { AppUser } from "@/types/db";

interface AppDataContextValue {
  currentUser: AppUser;
  users: AppUser[];
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({
  currentUser,
  users,
  children,
}: AppDataContextValue & { children: React.ReactNode }) {
  return (
    <AppDataContext.Provider value={{ currentUser, users }}>{children}</AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}
