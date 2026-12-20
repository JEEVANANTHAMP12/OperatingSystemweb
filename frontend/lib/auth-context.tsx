import { createContext, useContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

export type ProfileSummary = {
  fullName: string;
  avatarUrl: string | null;
};

export type AuthContextValue = {
  user: User | null;
  session: Session | null;
  accessToken: string | null;
  profile: ProfileSummary;
  initials: string;
  isAdmin: boolean;
  isPasswordRecovery: boolean;
  loading: boolean;
  signingOut: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "OS"
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
