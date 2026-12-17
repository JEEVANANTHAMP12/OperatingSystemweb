import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronDown,
  Cpu,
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
  { href: "#launch-video", label: "Preview" },
  { href: "#features", label: "Features" },
  { href: "#curriculum", label: "Curriculum" },
  { href: "#faq", label: "FAQ" },
] as const;

const COURSE_SUBLINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#launch-video", label: "Video Preview" },
  { href: "#features", label: "Core Features" },
  { href: "#faq", label: "FAQ" },
] as const;

export function SiteHeader() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(user);
  const firstName = profile.fullName.trim().split(/\s+/)[0] || "Dashboard";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<"course" | "curriculum" | null>(
    null,
  );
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

  function navigateSection(href: string) {
    setMobileOpen(false);
    setOpenGroup(null);
    window.setTimeout(() => {
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
      setActiveSection(href);
    }, 180);
  }

  function navigateRoute(to: string) {
    setMobileOpen(false);
    setOpenGroup(null);
    navigate(to);
  }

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

      <header className="sticky top-0 z-50 h-16 w-full border-b border-[var(--landing-border)] bg-[var(--landing-bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[var(--landing-ink)] transition-opacity hover:opacity-85"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-[var(--landing-blue-soft)] text-[var(--landing-blue-ink)] shadow-xs">
              <Cpu className="size-4" />
            </span>
            <span className="landing-display text-[17px] font-medium tracking-[-0.02em]">
              OS.learn
            </span>
          </Link>

          {/* Desktop underlined link navigation (collapses cleanly below lg) */}
          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-7"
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
                      className="animate-os-underline-in absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-[var(--landing-ink)]"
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
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="View OS.learn on GitHub"
              className="hidden size-8.5 items-center justify-center rounded-full text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)] lg:inline-flex"
            >
              <GithubIcon className="size-4" />
            </a>

            <ThemeToggle />

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to={dashboardHref}
                  className="inline-flex h-8.5 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--landing-surface)] px-3.5 text-[13px] font-medium text-[var(--landing-blue-ink)] transition-colors hover:bg-[var(--landing-blue-soft)]"
                >
                  <span>{firstName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-full text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to="/login"
                  className="inline-flex h-8.5 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-medium text-[var(--landing-muted)] transition-colors hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8.5 shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--landing-blue-soft)] px-4 text-[13px] font-medium text-[var(--landing-blue-ink)] transition-colors hover:opacity-90"
                >
                  Start Learning
                </Link>
              </div>
            )}

            {/* Editorial Left Slide-Over Sheet Navbar (< lg) */}
            <Sheet
              open={mobileOpen}
              onOpenChange={(next) => {
                setMobileOpen(next);
                if (!next) setOpenGroup(null);
              }}
            >
              <SheetTrigger
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--landing-border)] bg-[var(--landing-surface)]/80 text-[var(--landing-ink)] backdrop-blur-md transition-all duration-200 hover:border-[#3b82f6]/45 hover:bg-[var(--landing-blue-soft)] active:scale-95 lg:hidden"
              >
                <Menu
                  className={cn(
                    "size-4.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    mobileOpen && "rotate-90 scale-75 opacity-0",
                  )}
                />
              </SheetTrigger>

              <SheetContent
                side="left"
                showCloseButton={false}
                className="flex w-[min(86vw,340px)] flex-col justify-between gap-0 rounded-r-[24px] border-r border-[var(--landing-border)] bg-[var(--landing-bg)]/90 px-7 py-6 shadow-2xl backdrop-blur-2xl sm:max-w-sm"
              >
                <div className="flex min-h-0 flex-1 flex-col">
                  {/* Top Header Row: Brand with accent dot + Clean Close 'X' */}
                  <div className="flex items-center justify-between">
                    <Link
                      to="/"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-baseline gap-0.5"
                    >
                      <SheetTitle className="landing-display text-[22px] font-semibold tracking-[-0.03em] text-[var(--landing-ink)]">
                        OS.learn
                      </SheetTitle>
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-[var(--landing-blue)]"
                      />
                    </Link>

                    <SheetClose
                      aria-label="Close navigation menu"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[var(--landing-muted)] transition-all duration-200 hover:rotate-90 hover:bg-[var(--landing-surface)] hover:text-[var(--landing-ink)]"
                    >
                      <X className="size-5 stroke-[1.75]" />
                    </SheetClose>
                  </div>

                  {/* Editorial Spacious Nav List */}
                  <nav
                    aria-label="Mobile navigation"
                    className="mt-8 flex flex-1 flex-col gap-3.5 overflow-y-auto pr-1"
                  >
                    {/* Accordion 1: Course */}
                    <div
                      style={{ animationDelay: "35ms" }}
                      className="animate-os-menu-item-in"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenGroup((prev) =>
                            prev === "course" ? null : "course",
                          )
                        }
                        aria-expanded={openGroup === "course"}
                        className="flex w-full cursor-pointer items-center justify-between py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                      >
                        <span>Course</span>
                        <ChevronDown
                          className={cn(
                            "size-4 text-[var(--landing-muted)] transition-transform duration-200",
                            openGroup === "course" && "rotate-180",
                          )}
                        />
                      </button>

                      {openGroup === "course" && (
                        <div className="animate-os-slide-down mt-2 flex flex-col gap-2 border-l border-[var(--landing-border)] pl-4">
                          {COURSE_SUBLINKS.map((sub) => (
                            <button
                              key={sub.href}
                              type="button"
                              onClick={() => navigateSection(sub.href)}
                              className={cn(
                                "cursor-pointer py-1 text-left text-[15px] transition-colors",
                                activeSection === sub.href
                                  ? "font-medium text-[var(--landing-blue-ink)]"
                                  : "text-[var(--landing-muted)] hover:text-[var(--landing-ink)]",
                              )}
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Accordion 2: Curriculum */}
                    <div
                      style={{ animationDelay: "75ms" }}
                      className="animate-os-menu-item-in"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenGroup((prev) =>
                            prev === "curriculum" ? null : "curriculum",
                          )
                        }
                        aria-expanded={openGroup === "curriculum"}
                        className="flex w-full cursor-pointer items-center justify-between py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                      >
                        <span>Curriculum</span>
                        <ChevronDown
                          className={cn(
                            "size-4 text-[var(--landing-muted)] transition-transform duration-200",
                            openGroup === "curriculum" && "rotate-180",
                          )}
                        />
                      </button>

                      {openGroup === "curriculum" && (
                        <div className="animate-os-slide-down mt-2 flex flex-col gap-2 border-l border-[var(--landing-border)] pl-4">
                          <button
                            type="button"
                            onClick={() => navigateSection("#curriculum")}
                            className="cursor-pointer py-1 text-left text-[15px] text-[var(--landing-muted)] transition-colors hover:text-[var(--landing-ink)]"
                          >
                            All 10 Modules
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateRoute("/learn")}
                            className="cursor-pointer py-1 text-left text-[15px] text-[var(--landing-muted)] transition-colors hover:text-[var(--landing-ink)]"
                          >
                            Interactive Syllabus
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Direct Links */}
                    <button
                      type="button"
                      onClick={() => navigateSection("#features")}
                      style={{ animationDelay: "115ms" }}
                      className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                    >
                      Features
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateSection("#faq")}
                      style={{ animationDelay: "155ms" }}
                      className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                    >
                      FAQ
                    </button>

                    {isAuthenticated ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateRoute(dashboardHref)}
                          style={{ animationDelay: "195ms" }}
                          className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                        >
                          Dashboard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileOpen(false);
                            signOut();
                          }}
                          style={{ animationDelay: "235ms" }}
                          className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-muted)] transition-colors hover:text-[var(--landing-ink)]"
                        >
                          Sign out
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateRoute("/register")}
                          style={{ animationDelay: "195ms" }}
                          className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                        >
                          Start Learning
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateRoute("/login")}
                          style={{ animationDelay: "235ms" }}
                          className="animate-os-menu-item-in cursor-pointer py-1 text-left text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                        >
                          Sign in
                        </button>
                      </>
                    )}

                    {/* External Link with ↗ Arrow */}
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMobileOpen(false)}
                      style={{ animationDelay: "275ms" }}
                      className="animate-os-menu-item-in group flex items-center justify-between py-1 text-[20px] font-normal tracking-[-0.02em] text-[var(--landing-ink)] transition-colors hover:text-[var(--landing-blue-ink)]"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="size-4 text-[var(--landing-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--landing-ink)]" />
                    </a>

                    {/* Segmented Theme Switcher ([ Light | Dark ]) matching reference bottom pill */}
                    <div
                      style={{ animationDelay: "315ms" }}
                      className="animate-os-menu-item-in pt-4"
                    >
                      <div
                        role="group"
                        aria-label="Color theme"
                        className="inline-flex rounded-xl border border-[var(--landing-border)] bg-[var(--landing-surface)] p-1 backdrop-blur-sm"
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
                                "cursor-pointer rounded-lg px-4 py-1.5 text-xs font-medium capitalize transition-all duration-200",
                                active
                                  ? "bg-[var(--landing-card)] text-[var(--landing-ink)] shadow-xs"
                                  : "text-[var(--landing-muted)] hover:text-[var(--landing-ink)]",
                              )}
                            >
                              {mode}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
