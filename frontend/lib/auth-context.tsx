import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { getMyProfile } from "@/lib/api-service";
import { createClient } from "@/lib/supabase/client";

export type ProfileSummary = {
  fullName: string;
  avatarUrl: string | null;
};

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  accessToken: string | null;
  profile: ProfileSummary;
  initials: string;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const defaultProfile: ProfileSummary = { fullName: "Learner", avatarUrl: null };

const AuthContext = createContext<AuthContextValue | null>(null);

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

function fallbackProfile(user: User | null): ProfileSummary {
  if (!user) return defaultProfile;
  const metadataName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim()) ||
    undefined;
  const metadataAvatar =
    (typeof user.user_metadata?.avatar_url === "string" &&
      user.user_metadata.avatar_url) ||
    (typeof user.user_metadata?.picture === "string" &&
      user.user_metadata.picture) ||
    null;

  return {
    fullName: metadataName ?? user.email?.split("@")[0] ?? "Learner",
    avatarUrl: metadataAvatar,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileSummary>(defaultProfile);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (nextSession: Session | null) => {
    const nextUser = nextSession?.user ?? null;
    if (!nextUser) {
      setProfile(defaultProfile);
      return;
    }

    const base = fallbackProfile(nextUser);
    setProfile(base);

    if (nextSession?.access_token) {
      try {
        const remote = await getMyProfile(nextSession.access_token);
        setProfile({
          fullName: remote.fullName ?? base.fullName,
          avatarUrl: remote.avatarUrl ?? base.avatarUrl,
        });
      } catch {
        // Keep metadata fallback if backend profile fetch fails.
      }
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      loadProfile(data.session).finally(() => {
        if (mounted) setLoading(false);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void loadProfile(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    try {
      await supabase?.auth.signOut();
    } catch {
      // Clear local state regardless of network errors.
    }
    setSession(null);
    setUser(null);
    setProfile(defaultProfile);
  }, []);

  const isAdmin = Boolean(
    user?.app_metadata?.role === "admin" ||
      (Array.isArray(user?.app_metadata?.roles) &&
        user.app_metadata.roles.includes("admin")),
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      accessToken: session?.access_token ?? null,
      profile,
      initials: getInitials(profile.fullName),
      isAdmin,
      loading,
      signOut,
    }),
    [user, session, profile, isAdmin, loading, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
