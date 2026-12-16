import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Cpu, LogOut, Menu, X } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { TopBar } from "@/src/components/top-bar";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { useAuth } from "@/lib/auth-context";
import { topNavLinkClass } from "@/lib/nav";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/learn", label: "Learn" },
  { href: "/curriculum", label: "Curriculum" },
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
    <TopBar>
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-sm font-semibold tracking-tight"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform duration-300 ease-out group-hover:scale-[1.03]">
            <Cpu className="size-3.5" />
          </span>
          <span>
            OS<span className="text-muted-foreground">.learn</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {pathname === "/" ? (
            <>
              {[
                { href: "#features", label: "Explore" },
                { href: "#curriculum", label: "Curriculum" },
                { href: "#faq", label: "FAQ" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={topNavLinkClass(false)}
                >
                  {item.label}
                </a>
              ))}
            </>
          ) : isAuthenticated ? (
            navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={topNavLinkClass(
                  pathname === item.href ||
                    pathname.startsWith(`${item.href}/`),
                )}
              >
                {item.label}
              </Link>
            ))
          ) : null}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-border/60 bg-muted/40 py-1 pl-1 pr-2.5 text-xs font-medium transition-colors hover:bg-muted sm:inline-flex"
              >
                <UserAvatar
                  src={profile.avatarUrl}
                  initials={initials}
                  className="size-6"
                  fallbackClassName="text-[10px]"
                />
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
        <div className="animate-os-slide-down border-y border-border/60 bg-background md:hidden">
          <nav className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4">
            {pathname === "/" ? (
              <>
                {[
                  { href: "#features", label: "Explore" },
                  { href: "#curriculum", label: "Curriculum" },
                  { href: "#faq", label: "FAQ" },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "justify-start",
                    )}
                  >
                    {item.label}
                  </a>
                ))}
              </>
            ) : isAuthenticated ? (
              navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start",
                  )}
                >
                  {item.label}
                </Link>
              ))
            ) : null}
            {isAuthenticated ? (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 text-xs font-medium"
                >
                  <UserAvatar
                    src={profile.avatarUrl}
                    initials={initials}
                    className="size-7"
                    fallbackClassName="text-[10px]"
                  />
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
    </TopBar>
  );
}
