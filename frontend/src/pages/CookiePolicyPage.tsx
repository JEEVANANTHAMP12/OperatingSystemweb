import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Cookie, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "@/lib/auth-context";
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  readCookieConsent,
  saveCookieConsent,
  type CookieConsentPreferences,
} from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";

function BrandLogo() {
  return (
    <span className="blob-logo inline-flex flex-none items-end gap-0.5">
      <svg
        className="blob-logo-mark h-[34px] w-[30px] flex-none"
        viewBox="0 0 32 36"
        aria-hidden="true"
      >
        <path
          className="blob-logo-body"
          d="M16 3.2c7.6 0 12.6 5.4 12.6 13 0 8.1-5.3 13.1-12.9 13.1S3.4 24.2 3.4 16.6 8.6 3.2 16 3.2"
          fill="#2fa866"
        />
        <ellipse className="blob-logo-eye" cx="12.2" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
        <ellipse className="blob-logo-eye" cx="19.8" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
        <path
          className="blob-logo-smile"
          d="M13.4 21.2q2.6 2 5.2 0"
          fill="none"
          stroke="#1f2a24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect className="blob-logo-underline" x="5" y="32" width="22" height="3.2" rx="1.6" fill="#1f2a24" />
      </svg>
      <span className="blob-logo-text pb-[4px] font-['Gabarito',system-ui,sans-serif] text-[25px] font-bold leading-[28px] tracking-[-0.01em] text-[#1f2a24]">
        SLearn
      </span>
    </span>
  );
}

function BlobCookieSwitch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "flex h-[26px] w-11 shrink-0 cursor-pointer items-center rounded-full px-[3px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2fa866]",
        checked ? "justify-end bg-[#2fa866]" : "justify-start bg-[#d6e6d9]",
      )}
    >
      <span aria-hidden="true" className="size-5 rounded-full bg-white shadow-xs" />
    </button>
  );
}

export function CookiePolicyPage() {
  const { accessToken } = useAuth();
  const [saved, setSaved] = useState<CookieConsentPreferences | null>(() =>
    readCookieConsent(),
  );
  const [preferences, setPreferences] = useState(
    () => readCookieConsent()?.preferences ?? true,
  );
  const [analytics, setAnalytics] = useState(
    () => readCookieConsent()?.analytics ?? true,
  );
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const latest = readCookieConsent();
      setSaved(latest);
      if (latest) {
        setPreferences(latest.preferences);
        setAnalytics(latest.analytics);
      }
    };
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, sync);
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, sync);
  }, []);

  async function handleSave(
    nextPrefs: boolean,
    nextAnalytics: boolean,
    action: "accept_all" | "reject_non_essential" | "custom",
  ) {
    setSaving(true);
    setStatusMessage(null);
    try {
      const next = await saveCookieConsent({
        preferences: nextPrefs,
        analytics: nextAnalytics,
        action,
        accessToken,
      });
      setSaved(next);
      setPreferences(next.preferences);
      setAnalytics(next.analytics);
      setStatusMessage("Your cookie preferences have been saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#eef6ef] font-['Figtree',system-ui,sans-serif] text-[#1f2a24]">
      <header className="sticky top-0 z-40 border-b border-solid border-[#d6e6d9] bg-[#eef6ef]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="OSLearn Home"
            className="rounded-[12px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2fa866]"
          >
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-4 font-['Figtree',system-ui,sans-serif] text-[14px] font-semibold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back to home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.16)] sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e3f4e9] px-3.5 py-1.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium text-[#1e7a47]">
            <Cookie className="size-3.5" aria-hidden="true" />
            <span>Cookie Policy</span>
          </div>

          <h1 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.02em] text-[#1f2a24] sm:text-[42px] sm:leading-[48px]">
            Cookies &amp; local storage on OS.learn
          </h1>
          <p className="mt-2 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] text-[#5b6b62]">
            Last updated: December 18, 2026
          </p>

          <div className="mt-6 space-y-6 text-[15.5px] leading-[26px] text-[#3d4a42]">
            <p>
              OS.learn uses small browser cookies and local storage entries to
              keep your account secure, remember your interface preferences, and
              measure course activity when enabled. You control all
              non-essential categories below.
            </p>

            <div className="overflow-x-auto rounded-[16px] border border-solid border-[#d6e6d9]">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b border-solid border-[#d6e6d9] bg-[#f6fbf7] font-['DM_Mono','JetBrains_Mono',monospace] text-[11px] uppercase tracking-wider text-[#5b6b62]">
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Storage / Cookie</th>
                    <th className="px-4 py-3 font-medium">Purpose</th>
                    <th className="px-4 py-3 font-medium">Retention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6efe8]">
                  <tr className="transition-colors hover:bg-[#f6fbf7]">
                    <td className="px-4 py-3.5 font-semibold text-[#1f2a24]">
                      Essential
                    </td>
                    <td className="px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2a24]">
                      os_learn_cookie_consent, Supabase session
                    </td>
                    <td className="px-4 py-3.5">
                      Sign-in authentication, security tokens, and storing your
                      cookie consent choice.
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#5b6b62]">
                      Session / 1 year
                    </td>
                  </tr>
                  <tr className="transition-colors hover:bg-[#f6fbf7]">
                    <td className="px-4 py-3.5 font-semibold text-[#1f2a24]">
                      Preferences
                    </td>
                    <td className="px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2a24]">
                      theme, os_learn_contributors_v2
                    </td>
                    <td className="px-4 py-3.5">
                      Remembers your light/dark theme choice and landing page
                      contributor cache.
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#5b6b62]">
                      Until cleared
                    </td>
                  </tr>
                  <tr className="transition-colors hover:bg-[#f6fbf7]">
                    <td className="px-4 py-3.5 font-semibold text-[#1f2a24]">
                      Analytics
                    </td>
                    <td className="px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#1f2a24]">
                      os-learn:visitor-id, presence heartbeat
                    </td>
                    <td className="px-4 py-3.5">
                      Tracks active learner presence and anonymous usage metrics
                      for platform health.
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] text-[#5b6b62]">
                      Session / 1 year
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Interactive Cookie Preferences Panel */}
        <section
          aria-labelledby="manage-cookies-heading"
          className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.16)] sm:p-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="manage-cookies-heading"
                className="font-['Gabarito',system-ui,sans-serif] text-[24px] font-bold tracking-[-0.01em] text-[#1f2a24]"
              >
                Manage your cookie choices
              </h2>
              <p className="mt-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12.5px] text-[#5b6b62]">
                {saved
                  ? `Saved choice (${saved.action.replace(/_/g, " ")}) on ${new Date(saved.updatedAt).toLocaleString()}`
                  : "No custom choice recorded yet."}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3 rounded-[16px] bg-[#f6fbf7] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-[15px] font-bold text-[#1f2a24]">
                  <ShieldCheck className="size-4 text-[#2fa866]" aria-hidden="true" />
                  <span>Essential cookies</span>
                </p>
                <p className="mt-0.5 text-[14px] text-[#5b6b62]">
                  Required for login, CSRF/security protection, and saving your
                  cookie selection.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#e3f4e9] px-3 py-1 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium text-[#1e7a47]">
                Always active
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-solid border-[#e6efe8] pt-3.5">
              <div>
                <p className="text-[15px] font-bold text-[#1f2a24]">
                  Preferences
                </p>
                <p className="mt-0.5 text-[14px] text-[#5b6b62]">
                  Remember dark/light mode and optional UI caches.
                </p>
              </div>
              <BlobCookieSwitch
                checked={preferences}
                onCheckedChange={setPreferences}
                label="Toggle Preferences cookies"
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-solid border-[#e6efe8] pt-3.5">
              <div>
                <p className="text-[15px] font-bold text-[#1f2a24]">
                  Analytics &amp; Telemetry
                </p>
                <p className="mt-0.5 text-[14px] text-[#5b6b62]">
                  Send session presence heartbeats and aggregate telemetry.
                </p>
              </div>
              <BlobCookieSwitch
                checked={analytics}
                onCheckedChange={setAnalytics}
                label="Toggle Analytics cookies"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(preferences, analytics, "custom")}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#2fa866] px-6 font-['Figtree',system-ui,sans-serif] text-[14px] font-bold text-[#0b2414] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35b871] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                Save preferences
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true, true, "accept_all")}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-5 font-['Figtree',system-ui,sans-serif] text-[14px] font-bold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Accept all
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSave(false, false, "reject_non_essential")
                }
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-5 font-['Figtree',system-ui,sans-serif] text-[14px] font-bold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Essential only
              </button>
            </div>

            {statusMessage ? (
              <p
                role="status"
                className="inline-flex items-center gap-1.5 font-['Figtree',system-ui,sans-serif] text-[14px] font-semibold text-[#1e7a47]"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>{statusMessage}</span>
              </p>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="border-t border-solid border-[#d6e6d9] bg-white py-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 text-[14px] text-[#5b6b62] sm:px-6">
          <span>© 2026 OSLearn · Interactive Operating Systems Course</span>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/privacy" className="hover:text-[#1e7a47]">
              Privacy Policy
            </Link>
            <Link to="/" className="hover:text-[#1e7a47]">
              Home
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
