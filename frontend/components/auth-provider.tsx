import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";

import { clearAdminCache } from "@/lib/admin-cache";
import {
  getMyProfile,
  sendPresenceHeartbeat,
  triggerWelcomeEmail,
} from "@/lib/api-service";
import {
  AuthContext,
  getInitials,
  type AuthContextValue,
  type ProfileSummary,
} from "@/lib/auth-context";
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  hasCookieConsent,
} from "@/lib/cookie-consent";
import { createClient } from "@/lib/supabase/client";

const defaultProfile: ProfileSummary = { fullName: "Learner", avatarUrl: null };
const PROFILE_CACHE_PREFIX = "os-learn:profile:";
const WELCOME_CHECKED_PREFIX = "os-learn:welcome-checked:";

function hasUserAdminRole(user: User | null): boolean {
  return Boolean(
    user?.app_metadata?.role === "admin" ||
      (Array.isArray(user?.app_metadata?.roles) &&
        user.app_metadata.roles.includes("admin")),
  );
}

function hasCheckedWelcome(userId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(`${WELCOME_CHECKED_PREFIX}${userId}`) === "1";
  } catch {
    return false;
  }
}

function markCheckedWelcome(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${WELCOME_CHECKED_PREFIX}${userId}`, "1");
  } catch {
    // Ignore storage errors.
  }
}

function readCachedProfile(userId: string): ProfileSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${PROFILE_CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProfileSummary>;
    if (typeof parsed.fullName !== "string" || !parsed.fullName.trim()) {
      return null;
    }
    return {
      fullName: parsed.fullName,
      avatarUrl: typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : null,
    };
  } catch {
    return null;
  }
}

function writeCachedProfile(userId: string, profile: ProfileSummary): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${PROFILE_CACHE_PREFIX}${userId}`,
      JSON.stringify(profile),
    );
  } catch {
    // Profile caching is an optimisation; ignore quota/private-mode errors.
  }
}

function clearCachedProfile(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${PROFILE_CACHE_PREFIX}${userId}`);
  } catch {
    // Ignore.
  }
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
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() => {
    if (typeof window === "undefined") return false;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get("type") === "recovery" ||
      searchParams.get("type") === "recovery"
    );
  });
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  // Which user/token the profile request belongs to. Prevents a slow response
  // from overwriting the profile after the learner signs out or switches users.
  const profileUserIdRef = useRef<string | null>(null);
  const profileTokenRef = useRef<string | null>(null);
  const welcomeInFlightRef = useRef<string | null>(null);

  const loadProfile = useCallback(
    async (nextSession: Session | null, options: { force?: boolean } = {}) => {
      const nextUser = nextSession?.user ?? null;
      if (!nextUser) {
        profileUserIdRef.current = null;
        profileTokenRef.current = null;
        setProfile(defaultProfile);
        return;
      }

      const base = fallbackProfile(nextUser);
      // Paint the cached name/avatar immediately, then refresh in background.
      setProfile(readCachedProfile(nextUser.id) ?? base);
      profileUserIdRef.current = nextUser.id;

      const token = nextSession?.access_token;
      if (!token) return;
      if (!options.force && profileTokenRef.current === token) return;

      profileTokenRef.current = token;

      try {
        const remote = await getMyProfile(token);
        if (profileUserIdRef.current !== nextUser.id) return;
        const next = {
          fullName: remote.fullName ?? base.fullName,
          avatarUrl: remote.avatarUrl ?? base.avatarUrl,
        };
        setProfile(next);
        writeCachedProfile(nextUser.id, next);
        if (
          nextUser.email_confirmed_at &&
          !hasUserAdminRole(nextUser) &&
          !hasCheckedWelcome(nextUser.id) &&
          welcomeInFlightRef.current !== nextUser.id
        ) {
          welcomeInFlightRef.current = nextUser.id;
          void triggerWelcomeEmail(token)
            .then((res) => {
              if (res?.sent) {
                markCheckedWelcome(nextUser.id);
              }
            })
            .catch(() => {})
            .finally(() => {
              if (welcomeInFlightRef.current === nextUser.id) {
                welcomeInFlightRef.current = null;
              }
            });
        }
      } catch {
        // Keep the cached/metadata fallback if the backend fetch fails, and let
        // the next auth event retry.
        if (profileUserIdRef.current === nextUser.id) {
          profileTokenRef.current = null;
        }
      }
    },
    [],
  );

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        // Never block the shell on the profile request: the session is enough to
        // render the app, and the profile hydrates from cache immediately.
        void loadProfile(data.session);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setUser(null);
        setProfile(defaultProfile);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
      } else if (!nextSession || event === "SIGNED_OUT") {
        setIsPasswordRecovery(false);
      }
      if (!nextSession) {
        clearAdminCache();
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void loadProfile(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const accessToken = session?.access_token ?? null;

  // Presence heartbeat: keeps the admin console's "live users" accurate while
  // the app is open, respecting the user's analytics cookie preference.
  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    const beat = () => {
      if (cancelled || !hasCookieConsent("analytics")) return;
      void sendPresenceHeartbeat(accessToken).catch(() => {
        // Presence is best-effort; ignore network errors.
      });
    };

    beat();
    const interval = window.setInterval(beat, 60_000);
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, beat);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, beat);
    };
  }, [accessToken]);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);

    const supabase = createClient();
    try {
      // Attempt global revocation first while the access token is still present,
      // bounded so logout remains responsive on flaky networks; always clear
      // local session state if remote revocation fails or times out.
      await Promise.race([
        supabase?.auth.signOut({ scope: "global" }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
      await supabase?.auth.signOut({ scope: "local" }).catch(() => {});
    } catch {
      await supabase?.auth.signOut({ scope: "local" }).catch(() => {});
    } finally {
      const signedOutUserId = profileUserIdRef.current;
      profileUserIdRef.current = null;
      profileTokenRef.current = null;
      if (signedOutUserId) clearCachedProfile(signedOutUserId);
      clearAdminCache();
      setIsPasswordRecovery(false);
      setSession(null);
      setUser(null);
      setProfile(defaultProfile);
      signingOutRef.current = false;
      setSigningOut(false);
    }
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(session, { force: true });
  }, [loadProfile, session]);

  const isAdmin = hasUserAdminRole(user);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      accessToken: session?.access_token ?? null,
      profile,
      initials: getInitials(profile.fullName),
      isAdmin,
      isPasswordRecovery,
      loading,
      signingOut,
      clearPasswordRecovery,
      refreshProfile,
      signOut,
    }),
    [
      user,
      session,
      profile,
      isAdmin,
      isPasswordRecovery,
      loading,
      signingOut,
      clearPasswordRecovery,
      refreshProfile,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {signingOut ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 backdrop-blur-sm animate-os-fade-in"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3.5 text-sm font-medium text-foreground shadow-lg">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Signing out…</span>
          </div>
        </div>
      ) : null}
    </AuthContext.Provider>
  );
}
