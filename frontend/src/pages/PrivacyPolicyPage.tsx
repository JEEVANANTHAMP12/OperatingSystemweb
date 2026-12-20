import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { openCookieSettings } from "@/lib/cookie-consent";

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

export function PrivacyPolicyPage() {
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

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.16)] sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e3f4e9] px-3.5 py-1.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium text-[#1e7a47]">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span>Privacy Policy</span>
          </div>

          <h1 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.02em] text-[#1f2a24] sm:text-[42px] sm:leading-[48px]">
            How OS.learn handles your data
          </h1>
          <p className="mt-2 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] text-[#5b6b62]">
            Effective date: December 18, 2026
          </p>

          <div className="mt-8 space-y-6 text-[15.5px] leading-[26px] text-[#3d4a42]">
            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                1. Information we collect
              </h2>
              <p>
                When you create an account or use OS.learn, we collect only the
                information needed to run your learning workspace:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="font-semibold text-[#1f2a24]">
                    Account details:
                  </strong>{" "}
                  Your email address, display name, and optional profile avatar
                  managed through Supabase Authentication.
                </li>
                <li>
                  <strong className="font-semibold text-[#1f2a24]">
                    Learning progress:
                  </strong>{" "}
                  Completed lessons, challenge attempts, XP earned, earned
                  badges, and issued certificates.
                </li>
                <li>
                  <strong className="font-semibold text-[#1f2a24]">
                    Cookie preferences:
                  </strong>{" "}
                  Your selected cookie consent categories (Essential,
                  Preferences, Analytics) and consent timestamp.
                </li>
                <li>
                  <strong className="font-semibold text-[#1f2a24]">
                    Optional telemetry:
                  </strong>{" "}
                  Active session presence heartbeats when analytics cookies are
                  enabled.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                2. How we use your information
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Authenticate your session and sync progress across devices.
                </li>
                <li>
                  Send account verification, password reset, onboarding welcome,
                  and progress milestone emails.
                </li>
                <li>
                  Verify public certificates using their certificate code
                  without exposing private user identifiers.
                </li>
                <li>
                  Monitor API reliability and protect the platform against abuse.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                3. Third-party services &amp; embeds
              </h2>
              <p>
                OS.learn uses Supabase for authentication and database storage,
                and uses privacy-enhanced YouTube embeds (
                <code className="rounded-[8px] border border-solid border-[#d6e6d9] bg-white px-2 py-0.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] text-[#1f2a24]">
                  youtube-nocookie.com
                </code>
                ) for video lessons where applicable. We do not sell your
                personal data or serve third-party ad trackers.
              </p>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                4. Your choices &amp; rights
              </h2>
              <p>
                You can update your profile name or avatar on your Profile page,
                change your password at any time, and manage or withdraw
                non-essential cookie consent using{" "}
                <button
                  type="button"
                  onClick={() => openCookieSettings()}
                  className="cursor-pointer font-semibold text-[#1e7a47] underline underline-offset-4 hover:text-[#14532d]"
                >
                  Cookie Settings
                </button>{" "}
                or by visiting our{" "}
                <Link
                  to="/cookies"
                  className="font-semibold text-[#1e7a47] underline underline-offset-4 hover:text-[#14532d]"
                >
                  Cookie Policy
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-solid border-[#d6e6d9] bg-white py-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 text-[14px] text-[#5b6b62] sm:px-6">
          <span>© 2026 OSLearn · Interactive Operating Systems Course</span>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/cookies" className="hover:text-[#1e7a47]">
              Cookie Policy
            </Link>
            <button
              type="button"
              onClick={() => openCookieSettings()}
              className="cursor-pointer hover:text-[#1e7a47]"
            >
              Cookie Settings
            </button>
            <Link to="/" className="hover:text-[#1e7a47]">
              Home
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
