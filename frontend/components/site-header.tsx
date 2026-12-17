import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cpu, LogOut, Menu, X } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const GITHUB_URL = "https://github.com/JEEVANANTHAMP12/OperatingSystemweb";

const SECTION_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#launch-video", label: "Preview" },
  { href: "#features", label: "Features" },
  { href: "#curriculum", label: "Curriculum" },
  { href: "#faq", label: "FAQ" },
] as const;

export function SiteHeader() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const isAuthenticated = Boolean(user);
  const firstName = profile.fullName.trim().split(/\s+/)[0] || "Dashboard";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>("#overview");

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(ratio);

      // Update active section indicator based on scroll position
      let current = "#overview";
      for (const item of SECTION_LINKS) {
        const el = document.querySelector(item.href);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            current = item.href;
          }
        }
      }
      setActiveSection(current);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  const dashboardHref = isAdmin ? "/admin" : "/dashboard";

  return (
    <>
      {/* Top 2.5px blue scroll progress bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px] bg-transparent"
      >
        <div
          className="h-full origin-left bg-gradient-to-r from-[#3b82f6] to-[#2563eb] transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <header className="sticky top-0 z-50 h-[72px] w-full border-b border-[var(--landing-border)] bg-[var(--landing-bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-8">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[var(--landing-ink)] transition-opacity hover:opacity-85"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)] shadow-xs">
              <Cpu className="size-4.5" />
            </span>
            <span className="landing-display text-[19px] font-medium tracking-[-0.02em]">
              OS.learn
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-7 md:flex"
          >
            {SECTION_LINKS.map((item) => {
              const isActive = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative py-1 text-[14px] font-medium transition-colors",
                    isActive
                      ? "text-[var(--landing-ink)]"
                      : "text-[var(--landing-muted)] hover:text-[var(--landing-ink)]",
                  )}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-[var(--landing-ink)]"
                    />
                  )}
                </a>
              );
            })}
            <Link
              to="/learn"
              className="text-[14px] font-medium text-[var(--landing-muted)] transition-colors hover:text-[var(--landing-ink)]"
            >
              Syllabus
            </Link>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="View OS.learn on GitHub"
              className="hidden size-9 items-center justify-center rounded-full text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)] sm:inline-flex"
            >
              <GithubIcon className="size-4.5" />
            </a>

            <ThemeToggle />

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to={dashboardHref}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--landing-surface)] px-4 text-[13px] font-medium text-[var(--landing-blue-ink)] transition-colors hover:bg-[var(--landing-blue-soft)]"
                >
                  <span>{firstName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  className="inline-flex size-9 items-center justify-center rounded-full text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center rounded-full bg-[var(--landing-surface)] px-4.5 text-[13px] font-medium text-[var(--landing-blue-ink)] transition-colors hover:bg-[var(--landing-blue-soft)]"
                >
                  Start Learning
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              className="inline-flex size-9 items-center justify-center rounded-full text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface)] md:hidden"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu panel */}
        {mobileOpen && (
          <div className="border-b border-[var(--landing-border)] bg-[var(--landing-bg)] px-4 pb-5 pt-3 shadow-lg md:hidden">
            <nav className="flex flex-col gap-1">
              {SECTION_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface)]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/learn"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface)]"
              >
                Syllabus
              </Link>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
              >
                GitHub
              </a>
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-[var(--landing-border)] pt-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--landing-btn-bg)] px-5 text-sm font-medium text-[var(--landing-btn-fg)]"
                  >
                    Go to Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      signOut();
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--landing-border)] px-5 text-sm font-medium text-[var(--landing-muted)]"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--landing-btn-bg)] px-5 text-sm font-medium text-[var(--landing-btn-fg)]"
                  >
                    Start Learning Free
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--landing-border)] px-5 text-sm font-medium text-[var(--landing-ink)]"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
