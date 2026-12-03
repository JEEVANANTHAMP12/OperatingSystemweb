import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Cpu, LogOut, Menu, X } from "lucide-react";

import { GithubIcon } from "@/components/github-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/learn", label: "Learn" },
  { href: "/learn#curriculum", label: "Curriculum" },
  { href: "/dashboard", label: "Dashboard" },
];

export function SiteHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, initials, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-sm font-semibold tracking-tight"
        >
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Cpu className="size-4" />
          </span>
          <span>
            OS<span className="text-muted-foreground">.learn</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {isAuthenticated && pathname !== "/" &&
            navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "text-muted-foreground hover:text-foreground",
                  pathname === item.href && "text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          <a
            href="https://github.com/JEEVANANTHAMP12/OS"
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "text-muted-foreground hover:text-foreground",
            )}
          >
            <GithubIcon className="size-3.5" />
            GitHub
          </a>
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-border/60 bg-muted/40 py-1 pl-1 pr-2.5 text-xs font-medium transition-colors hover:bg-muted sm:inline-flex"
              >
                <span className="grid size-6 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  {initials}
                </span>
                <span className="max-w-28 truncate">{profile.fullName}</span>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={handleSignOut}
                className="hidden sm:inline-flex"
              >
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "hidden sm:inline-flex",
                )}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}
              >
                Get started
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-9 md:hidden",
            )}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border/60 bg-background md:hidden">
          <nav className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-4">
            {isAuthenticated && pathname !== "/" &&
              navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            <a
              href="https://github.com/JEEVANANTHAMP12/OS"
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "justify-start",
              )}
            >
              <GithubIcon className="size-3.5" />
              GitHub
            </a>
            {isAuthenticated ? (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 text-xs font-medium"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                    {initials}
                  </span>
                  <span className="truncate">{profile.fullName}</span>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={handleSignOut}
                >
                  <LogOut className="size-3.5" />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  to="/login"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "flex-1",
                  )}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className={cn(buttonVariants({ size: "sm" }), "flex-1")}
                >
                  Get started
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
