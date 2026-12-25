import { ArrowLeft, FileText } from "lucide-react";
import { Link } from "react-router-dom";

import { BrandLogo } from "@/components/brand-logo";

export function TermsOfServicePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#eef6ef] font-['Figtree',system-ui,sans-serif] text-[#1f2a24]">
      <header className="sticky top-0 z-40 border-b border-solid border-[#d6e6d9] bg-[#eef6ef]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="OSLearn Home"
            className="rounded-[12px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2fa866]"
          >
            <BrandLogo size="md" tone="light" />
          </Link>

          <Link
            to="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-solid border-[#c4dbc9] bg-white px-4 font-['Figtree',system-ui,sans-serif] text-[14px] font-semibold text-[#1f2a24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2fa866]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-[24px] border border-solid border-[#d6e6d9] bg-white p-6 shadow-[0px_20px_50px_-24px_rgba(31,42,36,0.16)] sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e3f4e9] px-3.5 py-1.5 font-['DM_Mono','JetBrains_Mono',monospace] text-[12px] font-medium text-[#1e7a47]">
            <FileText className="size-3.5" aria-hidden="true" />
            <span>Terms of Service</span>
          </div>

          <h1 className="mt-4 font-['Gabarito',system-ui,sans-serif] text-[32px] font-bold leading-[38px] tracking-[-0.02em] text-[#1f2a24] sm:text-[42px] sm:leading-[48px]">
            Terms of using OSLearn
          </h1>
          <p className="mt-2 font-['DM_Mono','JetBrains_Mono',monospace] text-[13px] text-[#5b6b62]">
            Effective date: December 25, 2026
          </p>

          <div className="mt-8 space-y-6 text-[15.5px] leading-[26px] text-[#3d4a42]">
            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                1. Free educational access
              </h2>
              <p>
                OSLearn is a free, open-source educational platform for learning
                operating systems concepts. You may browse lessons without an
                account. Creating an account lets you track progress, earn XP,
                collect badges, and receive completion certificates.
              </p>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                2. Accounts and acceptable use
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Keep your login credentials secure and accurate.</li>
                <li>
                  Do not abuse, scrape at excessive rates, attempt to bypass
                  authentication or rate limits, or disrupt the platform.
                </li>
                <li>
                  Do not misrepresent or forge OSLearn completion certificates.
                  Employers and reviewers can verify any code on{" "}
                  <Link
                    to="/verify"
                    className="font-semibold text-[#1e7a47] underline underline-offset-2"
                  >
                    /verify
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                3. Open-source content and code
              </h2>
              <p>
                Course source code and lesson materials are maintained in our
                public{" "}
                <a
                  href="https://github.com/JEEVANANTHAMP12/OperatingSystemweb"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1e7a47] underline underline-offset-2"
                >
                  GitHub repository
                </a>
                . Contributions are welcome and subject to the repository
                guidelines.
              </p>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                4. Disclaimer
              </h2>
              <p>
                OSLearn is provided &ldquo;as is&rdquo; without warranties of
                any kind. While we strive for technical accuracy, educational
                content and interactive simulations are intended for learning
                and should not be relied upon in safety-critical systems.
              </p>
            </section>

            <section className="space-y-2.5 rounded-[16px] bg-[#f6fbf7] p-5 sm:p-6">
              <h2 className="font-['Gabarito',system-ui,sans-serif] text-[21px] font-bold leading-[28px] text-[#1f2a24]">
                5. Privacy and cookies
              </h2>
              <p>
                Your use of OSLearn is also governed by our{" "}
                <Link
                  to="/privacy"
                  className="font-semibold text-[#1e7a47] underline underline-offset-2"
                >
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link
                  to="/cookies"
                  className="font-semibold text-[#1e7a47] underline underline-offset-2"
                >
                  Cookie Policy
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
