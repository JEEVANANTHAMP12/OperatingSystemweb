import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpen,
  Loader2,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { GithubIcon } from "@/components/github-icon";
import { useTheme } from "@/components/theme-context";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const GITHUB_URL = "https://github.com/JEEVANANTHAMP12/OperatingSystemweb";

const SECTION_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#method", label: "Method" },
  { href: "#syllabus", label: "Syllabus" },
  { href: "#open-source", label: "Contribute" },
  { href: "#faq", label: "FAQ" },
] as const;

export function SiteHeader() {
  const { user, profile, isAdmin, signingOut, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(user);
  const firstName = profile.fullName.trim().split(/\s+/)[0] || "Dashboard";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("#overview");

  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeSectionRef = useRef<string>("#overview");

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      let current = "#overview";
      for (const item of SECTION_LINKS) {
        const el = document.querySelector(item.href);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            current = item.href;
          }
        }
      }
      if (current !== activeSectionRef.current) {
        activeSectionRef.current = current;
        setActiveSection(current);
      }
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const dashboardHref = isAdmin ? "/admin" : "/dashboard";

  async function handleSignOut() {
    setMobileOpen(false);
    await signOut();
    navigate("/login", { replace: true });
  }

  function navigateSection(href: string) {
    setMobileOpen(false);
    setActiveSection(href);
    activeSectionRef.current = href;
    window.setTimeout(() => {
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }, 150);
  }

  function navigateRoute(to: string) {
    setMobileOpen(false);
    navigate(to);
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-[#2563eb] dark:bg-[#60a5fa]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      <header className="sticky top-0 z-50 h-16 w-full border-b border-[var(--landing-border)] bg-[var(--landing-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[var(--landing-ink)] transition-opacity hover:opacity-90"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-[#2563eb] text-white shadow-2xs">
                <BookOpen className="size-3.5" />
              </span>
              <span className="landing-display text-[17px] font-bold tracking-[-0.02em]">
                OS.learn
              </span>
            </Link>

            <nav
              aria-label="Landing sections"
              className="hidden items-center gap-1 whitespace-nowrap lg:flex"
            >
              {SECTION_LINKS.map((item) => {
                const isActive = activeSection === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      activeSectionRef.current = item.href;
                      setActiveSection(item.href);
                    }}
                    className={cn(
                      "relative rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
                      isActive
                        ? "text-[var(--landing-ink)]"
                        : "text-[var(--landing-muted)] hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)]",
                    )}
                  >
                    {item.label}
                    {isActive ? (
                      <motion.span
                        layoutId="landing-header-indicator"
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 36,
                        }}
                        aria-hidden="true"
                        className="absolute inset-x-3 -bottom-[15px] h-[2px] rounded-full bg-[var(--landing-blue)]"
                      />
                    ) : null}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 whitespace-nowrap">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="View OS.learn on GitHub"
              className="hidden size-9 items-center justify-center rounded-lg text-[var(--landing-muted)] transition-colors duration-150 hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)] lg:inline-flex"
            >
              <GithubIcon className="size-4" />
            </a>

            <ThemeToggle />

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to={dashboardHref}
                  className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] px-3.5 text-[13px] font-medium text-[var(--landing-blue-ink)] transition-colors duration-150 hover:bg-[var(--landing-blue-soft)]"
                >
                  <span>{firstName}</span>
                </Link>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                  aria-label={signingOut ? "Signing out" : "Sign out"}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--landing-muted)] transition-colors duration-150 hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)] disabled:opacity-60"
                >
                  {signingOut ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to="/login"
                  className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium text-[var(--landing-muted)] transition-colors duration-150 hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)] active:scale-[0.98]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-[var(--landing-btn-bg)] px-3.5 text-[13px] font-medium text-[var(--landing-btn-fg)] shadow-2xs transition-[opacity,transform] duration-150 hover:opacity-92 active:scale-[0.98]"
                >
                  Start free
                </Link>
              </div>
            )}

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                aria-label={
                  mobileOpen ? "Close navigation menu" : "Open navigation menu"
                }
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] text-[var(--landing-ink)] transition-colors duration-150 hover:border-foreground/20 active:scale-[0.97] lg:hidden"
              >
                <Menu className="size-4.5" />
              </SheetTrigger>

              <SheetContent
                side="left"
                showCloseButton={false}
                className="flex w-[min(86vw,340px)] flex-col justify-between gap-0 rounded-r-2xl border-r border-[var(--landing-border)] bg-[var(--landing-surface)] px-6 py-5 shadow-xl sm:max-w-sm"
              >
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex items-center justify-between border-b border-[var(--landing-border)] pb-4">
                    <Link
                      to="/"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2"
                    >
                      <span className="flex size-7 items-center justify-center rounded-md bg-[#2563eb] text-white">
                        <BookOpen className="size-3.5" />
                      </span>
                      <SheetTitle className="landing-display text-lg font-bold tracking-[-0.02em] text-[var(--landing-ink)]">
                        OS.learn
                      </SheetTitle>
                    </Link>

                    <SheetClose
                      aria-label="Close navigation menu"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)]"
                    >
                      <X className="size-4.5" />
                    </SheetClose>
                  </div>

                  <nav
                    aria-label="Mobile navigation"
                    className="mt-5 flex flex-1 flex-col gap-1 overflow-y-auto"
                  >
                    <p className="mb-1 px-2 font-mono text-[10px] font-medium tracking-[0.14em] text-[var(--landing-subtle)] uppercase">
                      Sections
                    </p>
                    {SECTION_LINKS.map((item) => {
                      const active = activeSection === item.href;
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => navigateSection(item.href)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-[15px] font-medium transition-colors",
                            active
                              ? "bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)]"
                              : "text-[var(--landing-ink)] hover:bg-[var(--landing-surface-soft)]",
                          )}
                        >
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <div className="my-3 border-t border-[var(--landing-border)]" />

                    <p className="mb-1 px-2 font-mono text-[10px] font-medium tracking-[0.14em] text-[var(--landing-subtle)] uppercase">
                      Platform
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateRoute("/learn")}
                      className="cursor-pointer rounded-lg px-2.5 py-2 text-left text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface-soft)]"
                    >
                      Open Interactive Reader
                    </button>

                    {isAuthenticated ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateRoute(dashboardHref)}
                          className="cursor-pointer rounded-lg px-2.5 py-2 text-left text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface-soft)]"
                        >
                          Dashboard
                        </button>
                        <button
                          type="button"
                          disabled={signingOut}
                          onClick={() => void handleSignOut()}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[15px] font-medium text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)] disabled:opacity-60"
                        >
                          {signingOut ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : null}
                          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateRoute("/register")}
                          className="cursor-pointer rounded-lg px-2.5 py-2 text-left text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface-soft)]"
                        >
                          Start Reading Free
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateRoute("/login")}
                          className="cursor-pointer rounded-lg px-2.5 py-2 text-left text-[15px] font-medium text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface-soft)] hover:text-[var(--landing-ink)]"
                        >
                          Sign in
                        </button>
                      </>
                    )}

                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMobileOpen(false)}
                      className="group flex items-center justify-between rounded-lg px-2.5 py-2 text-[15px] font-medium text-[var(--landing-ink)] transition-colors hover:bg-[var(--landing-surface-soft)]"
                    >
                      <span>GitHub Repository</span>
                      <ArrowUpRight className="size-4 text-[var(--landing-subtle)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--landing-ink)]" />
                    </a>
                  </nav>

                  <div className="border-t border-[var(--landing-border)] pt-4">
                    <div
                      role="group"
                      aria-label="Color theme"
                      className="grid grid-cols-2 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface-soft)] p-1"
                    >
                      {(["light", "dark"] as const).map((mode) => {
                        const active = resolvedTheme === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setTheme(mode)}
                            className={cn(
                              "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors duration-150",
                              active
                                ? "bg-[var(--landing-card)] text-[var(--landing-ink)] shadow-2xs"
                                : "text-[var(--landing-muted)] hover:text-[var(--landing-ink)]",
                            )}
                          >
                            {mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
