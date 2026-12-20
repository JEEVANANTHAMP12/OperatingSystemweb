import { useEffect, useState } from "react";
import {
  BarChart3,
  Check,
  ChevronDown,
  Cookie,
  Lock,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Link, useLocation } from "react-router-dom";

import { CookieSwitch } from "@/components/cookie-switch";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  OPEN_COOKIE_SETTINGS_EVENT,
  readCookieConsent,
  saveCookieConsent,
  type CookieConsentAction,
} from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type CategoryId = "essential" | "preferences" | "analytics";

export function CookieConsentBanner() {
  const { accessToken } = useAuth();
  const { pathname } = useLocation();

  const [bannerOpen, setBannerOpen] = useState(
    () => readCookieConsent() === null,
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<CategoryId | null>(
    null,
  );
  const [preferences, setPreferences] = useState(
    () => readCookieConsent()?.preferences ?? true,
  );
  const [analytics, setAnalytics] = useState(
    () => readCookieConsent()?.analytics ?? true,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      const current = readCookieConsent();
      setPreferences(current?.preferences ?? true);
      setAnalytics(current?.analytics ?? true);
      setBannerOpen(false);
      setModalOpen(true);
    };

    const onChanged = () => {
      const current = readCookieConsent();
      if (current) {
        setPreferences(current.preferences);
        setAnalytics(current.analytics);
        setBannerOpen(false);
        setModalOpen(false);
      }
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChanged);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
      window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChanged);
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  async function applyChoice(
    nextPrefs: boolean,
    nextAnalytics: boolean,
    action: CookieConsentAction,
  ) {
    setSaving(true);
    try {
      await saveCookieConsent({
        preferences: nextPrefs,
        analytics: nextAnalytics,
        action,
        accessToken,
      });
      setBannerOpen(false);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  // On /cookies the user already has the full inline preference panel; don't stack the initial banner over it.
  const showBanner = bannerOpen && !modalOpen && pathname !== "/cookies";

  return (
    <MotionConfig reducedMotion="user">
      {/* Full-width Bottom Cookie Bar */}
      <AnimatePresence>
        {showBanner ? (
          <motion.aside
            key="cookie-banner"
            role="dialog"
            aria-label="Cookie notice"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="fixed inset-x-0 bottom-0 z-[80] border-t border-border bg-[#f5f5f5]/95 backdrop-blur-md dark:bg-[#0d1320]/95"
          >
            <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:px-8">
              <p className="max-w-2xl text-[13px] leading-relaxed text-foreground/90">
                We use cookies to provide you the best experience on our website.
                Read our{" "}
                <Link
                  to="/privacy"
                  className="font-medium underline underline-offset-4 transition-colors hover:text-primary"
                >
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link
                  to="/cookies"
                  className="font-medium underline underline-offset-4 transition-colors hover:text-primary"
                >
                  Cookie Policy
                </Link>{" "}
                or manage what you store anytime.
              </p>

              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void applyChoice(true, true, "accept_all")}
                  className="inline-flex h-9 min-w-[116px] cursor-pointer items-center justify-center rounded-md bg-[#111111] px-5 text-xs font-semibold tracking-wider text-white uppercase transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
                >
                  Got It
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setBannerOpen(false);
                    setModalOpen(true);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-foreground/45 bg-background px-4 text-xs font-medium text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground hover:bg-secondary/70 active:scale-[0.98] disabled:opacity-50"
                >
                  Cookie Settings
                </button>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* Modern Preferences Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <motion.div
            key="cookie-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/35 p-0 backdrop-blur-md dark:bg-black/60 sm:items-center sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cookie-modal-title"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.26, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg overflow-hidden rounded-t-3xl border border-border/80 bg-card shadow-2xl sm:rounded-3xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
              />

              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <Cookie className="size-4.5" />
                  </span>
                  <div>
                    <h2
                      id="cookie-modal-title"
                      className="text-base font-semibold tracking-tight text-foreground"
                    >
                      Cookie Preferences
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Control how OS.learn stores cookies and local preferences.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Close cookie preferences"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Category Cards */}
              <div className="max-h-[60vh] space-y-3 overflow-y-auto px-6 py-5">
                {/* 1. Strictly Necessary */}
                <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCategory((prev) =>
                          prev === "essential" ? null : "essential",
                        )
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                        <Lock className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          Strictly Necessary
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "essential" && "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Sign-in sessions, security, and saving consent.
                        </p>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Always on
                    </span>
                  </div>

                  {expandedCategory === "essential" ? (
                    <div className="mt-3 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
                      Includes your Supabase auth token and{" "}
                      <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                        os_learn_cookie_consent
                      </code>
                      . These cannot be disabled because the platform cannot
                      authenticate securely without them.
                    </div>
                  ) : null}
                </div>

                {/* 2. Preferences */}
                <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCategory((prev) =>
                          prev === "preferences" ? null : "preferences",
                        )
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        <SlidersHorizontal className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          Preferences
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "preferences" &&
                                "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Theme mode and landing contributor caching.
                        </p>
                      </div>
                    </button>
                    <CookieSwitch
                      checked={preferences}
                      onCheckedChange={setPreferences}
                      label="Toggle Preferences cookies"
                    />
                  </div>

                  {expandedCategory === "preferences" ? (
                    <div className="mt-3 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
                      Stores your{" "}
                      <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                        theme
                      </code>{" "}
                      selection (light/dark) and{" "}
                      <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                        os_learn_contributors_v1
                      </code>{" "}
                      so pages load cleanly without repeated GitHub requests.
                    </div>
                  ) : null}
                </div>

                {/* 3. Analytics & Telemetry */}
                <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCategory((prev) =>
                          prev === "analytics" ? null : "analytics",
                        )
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        <BarChart3 className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          Analytics &amp; Telemetry
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "analytics" && "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Session presence heartbeats and health metrics.
                        </p>
                      </div>
                    </button>
                    <CookieSwitch
                      checked={analytics}
                      onCheckedChange={setAnalytics}
                      label="Toggle Analytics cookies"
                    />
                  </div>

                  {expandedCategory === "analytics" ? (
                    <div className="mt-3 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
                      Uses an anonymous{" "}
                      <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                        os-learn:visitor-id
                      </code>{" "}
                      and periodic presence heartbeats when signed in to help us
                      understand course activity.
                    </div>
                  ) : null}
                </div>

                <p className="pt-1 text-[11px] text-muted-foreground">
                  Review full details in our{" "}
                  <Link
                    to="/privacy"
                    onClick={() => setModalOpen(false)}
                    className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/cookies"
                    onClick={() => setModalOpen(false)}
                    className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-6 py-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    void applyChoice(false, false, "reject_non_essential")
                  }
                >
                  Reject optional
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() =>
                      void applyChoice(preferences, analytics, "custom")
                    }
                  >
                    <Check className="size-3.5" />
                    Save preferences
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={saving}
                    onClick={() => void applyChoice(true, true, "accept_all")}
                  >
                    Accept all
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
