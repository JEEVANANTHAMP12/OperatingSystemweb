import { useEffect, useState } from "react";
import {
  BarChart3,
  Check,
  ChevronDown,
  Cookie,
  Loader2,
  Lock,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Link, useLocation } from "react-router-dom";

import { CookieSwitch } from "@/components/cookie-switch";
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
    () => readCookieConsent()?.preferences ?? false,
  );
  const [analytics, setAnalytics] = useState(
    () => readCookieConsent()?.analytics ?? false,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      const current = readCookieConsent();
      setPreferences(current?.preferences ?? false);
      setAnalytics(current?.analytics ?? false);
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
      {/* OSLearn Floating Cookie Banner */}
      <AnimatePresence>
        {showBanner ? (
          <motion.aside
            key="cookie-banner"
            role="dialog"
            aria-label="Cookie preferences"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-[920px] font-['Nunito',system-ui,sans-serif] sm:inset-x-6 sm:bottom-5"
          >
            <div className="flex flex-col gap-4 rounded-[24px] border-2 border-[#cdeeb0] border-b-4 bg-white p-4 shadow-[0_20px_50px_-16px_rgba(31,36,48,0.22)] sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5 dark:border-border dark:bg-card">
              <div className="flex items-start gap-3.5 sm:items-center">
                <span className="grid size-11 shrink-0 place-items-center rounded-[14px] border-2 border-b-4 border-[#f5d98b] bg-[#fff4d6] text-[#9a5b00] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                  <Cookie className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-extrabold leading-tight text-[#1f2430] dark:text-foreground">
                    We use cookies to keep OSLearn smooth
                  </p>
                  <p className="mt-1 text-[13px] font-semibold leading-snug text-[#4b5263] dark:text-muted-foreground">
                    Essential cookies keep you signed in. Optional ones save your
                    theme and help improve lessons. See our{" "}
                    <Link
                      to="/privacy"
                      className="font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
                    >
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      to="/cookies"
                      className="font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
                    >
                      Cookie Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void applyChoice(false, false, "reject_non_essential")
                  }
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] px-3 text-[13px] font-extrabold text-[#4b5263] transition-colors hover:bg-[#f6f7f9] hover:text-[#1f2430] disabled:opacity-50 dark:text-muted-foreground dark:hover:bg-secondary dark:hover:text-foreground"
                >
                  Essential only
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setBannerOpen(false);
                    setModalOpen(true);
                  }}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#e5e7eb] border-b-4 bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-all duration-150 hover:border-[#cdeeb0] hover:bg-[#f6f7f9] active:translate-y-[2px] active:border-b-2 disabled:opacity-50 dark:border-border dark:bg-secondary dark:text-foreground"
                >
                  Customize
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void applyChoice(true, true, "accept_all")}
                  className="inline-flex h-10 min-w-[112px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] px-5 text-[13px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  Accept all
                </button>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* OSLearn Preferences Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <motion.div
            key="cookie-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/35 p-0 font-['Nunito',system-ui,sans-serif] backdrop-blur-md dark:bg-black/60 sm:items-center sm:p-4"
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
              className="relative w-full max-w-lg overflow-hidden rounded-t-[28px] border-2 border-[#e5e7eb] border-b-4 bg-white shadow-2xl sm:rounded-[28px] dark:border-border dark:bg-card"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-border/70 bg-[#eefbe3]/70 px-6 py-5 dark:bg-emerald-500/10">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-b-4 border-[#f5d98b] bg-[#fff4d6] text-[#9a5b00] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                    <Cookie className="size-5" />
                  </span>
                  <div>
                    <h2
                      id="cookie-modal-title"
                      className="text-[19px] font-extrabold tracking-[-0.01em] text-[#1f2430] dark:text-foreground"
                    >
                      Cookie Preferences
                    </h2>
                    <p className="text-[13px] font-semibold text-[#4b5263] dark:text-muted-foreground">
                      Choose what OSLearn can store on your device.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Close cookie preferences"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white hover:text-foreground dark:hover:bg-secondary"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Category Cards */}
              <div className="max-h-[60vh] space-y-3 overflow-y-auto px-6 py-5">
                {/* 1. Strictly Necessary */}
                <div className="rounded-[18px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/80 p-4 dark:border-border dark:bg-secondary/35">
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
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#eefbe3] text-[#3c8c02] dark:bg-emerald-500/20 dark:text-emerald-300">
                        <Lock className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                          Strictly Necessary
                          <ChevronDown
                            className={cn(
                              "size-4 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "essential" && "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-[12px] font-semibold text-muted-foreground">
                          Sign-in sessions, security, and saving consent.
                        </p>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-full bg-[#eefbe3] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
                      Always on
                    </span>
                  </div>

                  {expandedCategory === "essential" ? (
                    <div className="mt-3 border-t border-border/60 pt-3 text-[12px] font-semibold leading-relaxed text-muted-foreground">
                      Includes your sign-in session token and{" "}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-foreground dark:bg-card">
                        os_learn_cookie_consent
                      </code>
                      . These stay active so the platform works securely.
                    </div>
                  ) : null}
                </div>

                {/* 2. Preferences */}
                <div className="rounded-[18px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/80 p-4 dark:border-border dark:bg-secondary/35">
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
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#e6f6fe] text-[#0e7ac0] dark:bg-sky-500/20 dark:text-sky-300">
                        <SlidersHorizontal className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                          Preferences
                          <ChevronDown
                            className={cn(
                              "size-4 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "preferences" &&
                                "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-[12px] font-semibold text-muted-foreground">
                          Theme mode and cached page details.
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
                    <div className="mt-3 border-t border-border/60 pt-3 text-[12px] font-semibold leading-relaxed text-muted-foreground">
                      Remembers your light/dark{" "}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-foreground dark:bg-card">
                        theme
                      </code>{" "}
                      selection and contributor list cache so pages load faster.
                    </div>
                  ) : null}
                </div>

                {/* 3. Analytics & Telemetry */}
                <div className="rounded-[18px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/80 p-4 dark:border-border dark:bg-secondary/35">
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
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-500/20 dark:text-purple-300">
                        <BarChart3 className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                          Analytics &amp; Telemetry
                          <ChevronDown
                            className={cn(
                              "size-4 text-muted-foreground transition-transform duration-200",
                              expandedCategory === "analytics" && "rotate-180",
                            )}
                          />
                        </p>
                        <p className="text-[12px] font-semibold text-muted-foreground">
                          Anonymous visit ID and session activity metrics.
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
                    <div className="mt-3 border-t border-border/60 pt-3 text-[12px] font-semibold leading-relaxed text-muted-foreground">
                      Uses an anonymous visitor ID to help us understand active
                      learning and improve course content.
                    </div>
                  ) : null}
                </div>

                <p className="pt-1 text-[12px] font-semibold text-muted-foreground">
                  Review full details in our{" "}
                  <Link
                    to="/privacy"
                    onClick={() => setModalOpen(false)}
                    className="font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/cookies"
                    onClick={() => setModalOpen(false)}
                    className="font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-[#f6f7f9]/60 px-6 py-4 dark:bg-secondary/20">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void applyChoice(false, false, "reject_non_essential")
                  }
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] px-3 text-[13px] font-extrabold text-[#4b5263] transition-colors hover:bg-white hover:text-[#1f2430] disabled:opacity-50 dark:text-muted-foreground dark:hover:bg-secondary"
                >
                  Reject optional
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void applyChoice(preferences, analytics, "custom")
                    }
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#e5e7eb] border-b-4 bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-all hover:border-[#cdeeb0] active:translate-y-[2px] active:border-b-2 disabled:opacity-50 dark:border-border dark:bg-secondary dark:text-foreground"
                  >
                    {saving ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5 text-[#58cc02]" />
                    )}
                    Save choices
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void applyChoice(true, true, "accept_all")}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[13px] font-extrabold text-[#173a00] transition-all hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
                  >
                    Accept all
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
