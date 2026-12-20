import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";
import { openCookieSettings } from "@/lib/cookie-consent";

const GITHUB_URL = "https://github.com/JEEVANANTHAMP12/OperatingSystemweb";
const CONTRIBUTING_URL = `${GITHUB_URL}/blob/main/CONTRIBUTING.md`;
const GOOD_FIRST_ISSUES_URL = `${GITHUB_URL}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`;

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--landing-border)] bg-[var(--landing-surface)] pb-10 pt-14">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row">
          <div className="max-w-[340px] space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-md bg-[#2563eb] text-white">
                <BookOpen className="size-3.5" />
              </span>
              <span className="landing-display text-[17px] font-bold tracking-[-0.02em] text-[var(--landing-ink)]">
                OS.learn
              </span>
            </Link>
            <p className="text-[14px] leading-[22px] text-[var(--landing-subtle)]">
              An open operating systems course you study at your own pace, with
              interactive diagrams and checkpoints that make the hard parts
              click.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 sm:gap-12">
            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-[var(--landing-ink)]">
                Study
              </span>
              <Link
                to="/learn"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                All Lessons
              </Link>
              <Link
                to="/learn/what-is-an-operating-system"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Lesson 1.1
              </Link>
              <a
                href="#syllabus"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                10-Module Syllabus
              </a>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-[var(--landing-ink)]">
                Platform
              </span>
              <Link
                to="/register"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Create Free Account
              </Link>
              <Link
                to="/login"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Sign in
              </Link>
              <a
                href="#faq"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Questions & Answers
              </a>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-[var(--landing-ink)]">
                Open Source
              </span>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                <GithubIcon className="size-3.5" />
                <span>GitHub repository</span>
              </a>
              <a
                href={CONTRIBUTING_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Contributing guide
              </a>
              <a
                href={GOOD_FIRST_ISSUES_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Good first issues
              </a>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-[var(--landing-ink)]">
                Privacy & Legal
              </span>
              <Link
                to="/privacy"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Privacy Policy
              </Link>
              <Link
                to="/cookies"
                className="text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Cookie Policy
              </Link>
              <button
                type="button"
                onClick={() => openCookieSettings()}
                className="cursor-pointer text-left text-[13px] text-[var(--landing-subtle)] transition-colors hover:text-[var(--landing-ink)]"
              >
                Cookie Settings
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-2 border-t border-[var(--landing-border)] pt-6 text-[13px] text-[var(--landing-subtle)] sm:flex-row sm:items-center">
          <span>© 2026 OS.learn · Open-Source Operating Systems Course</span>
          <span>Made for anyone who has ever got lost in a page table.</span>
        </div>
      </div>
    </footer>
  );
}
