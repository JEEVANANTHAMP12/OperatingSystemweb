import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Cpu, Layers, LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  section: "dashboard" | "learn";
};

export function AppHeader({ section }: AppHeaderProps) {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { profile, initials, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  const navItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      active: section === "dashboard",
    },
    {
      href: "/learn",
      label: "Learn",
      icon: BookOpen,
      active: section === "learn" && hash !== "#curriculum",
    },
    {
      href: "/learn#curriculum",
      label: "Curriculum",
      icon: Layers,
      active: section === "learn" && hash === "#curriculum",
    },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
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
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors",
                  item.active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <div className="hidden items-center gap-2 rounded-full border border-border/60 bg-muted/40 py-1 pl-1 pr-2.5 sm:flex">
            <span className="grid size-6 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {initials}
            </span>
            <span className="max-w-32 truncate text-xs font-medium">
              {profile.fullName}
            </span>
          </div>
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
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "justify-start gap-2",
                  item.active && "bg-muted text-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
              <div className="flex items-center gap-2 text-xs font-medium">
                <span className="grid size-7 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  {initials}
                </span>
                <span className="truncate">{profile.fullName}</span>
              </div>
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
          </nav>
        </div>
      ) : null}
    </header>
  );
}
