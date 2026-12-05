import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Cpu,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  ServerCog,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { TopBar } from "@/src/components/top-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { prefetchAdminConsole } from "@/lib/admin-prefetch";
import { useAuth } from "@/lib/auth-context";
import { topNavLinkClass } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, end: false },
  { to: "/admin/system", label: "System", icon: ServerCog, end: false },
];

/**
 * Router-level guard + dedicated shell for the admin console. Requires an
 * authenticated admin (Supabase `app_metadata.role === "admin"` or
 * `app_metadata.roles` including `"admin"`); non-admins are sent back to the
 * learner dashboard. Backend admin routes are independently protected by
 * `adminMiddleware`.
 */
export function AdminOnlyLayout() {
  const {
    user,
    profile,
    initials,
    isAdmin,
    loading,
    signOut,
    accessToken,
  } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Warm the other admin sections after the current page has had time to
  // paint, so route changes feel instant.
  useEffect(() => {
    if (!accessToken) return;
    const timer = window.setTimeout(() => {
      prefetchAdminConsole(accessToken);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [accessToken]);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground" />
          Loading the admin console…
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const section = pathname.startsWith("/admin/profile")
    ? { to: "/admin/profile", label: "Profile", icon: User, end: true }
    : (ADMIN_NAV.find((item) =>
        item.end ? pathname === item.to : pathname.startsWith(item.to),
      ) ?? ADMIN_NAV[0]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-muted/20">
      <TopBar>
        <div className="mx-auto grid h-14 w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/admin"
            className="group flex shrink-0 items-center justify-self-start gap-2.5 text-sm font-semibold tracking-tight"
          >
            <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform duration-300 ease-out group-hover:scale-[1.03]">
              <Cpu className="size-3.5" />
            </span>
            <span>
              OS<span className="text-muted-foreground">.learn</span>
            </span>
            <span className="ml-1 hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Admin
            </span>
          </Link>

          <nav className="hidden items-center justify-center md:flex">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => topNavLinkClass(isActive)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-self-end gap-1.5">
            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="group/account hidden h-9 cursor-pointer items-center gap-2 rounded-full pl-1 pr-2 outline-none sm:flex"
                  />
                }
              >
                <UserAvatar
                  src={profile.avatarUrl}
                  initials={initials}
                  className="size-7 ring-1 ring-border/60 transition-[box-shadow,transform] duration-200 group-hover/account:ring-foreground/20 group-focus-visible/account:ring-2 group-focus-visible/account:ring-ring/50 group-focus-visible/account:ring-offset-2 group-focus-visible/account:ring-offset-background"
                  fallbackClassName="text-[10px]"
                />
                <span className="hidden max-w-28 truncate text-[13px] font-medium text-foreground/80 transition-colors group-hover/account:text-foreground lg:block">
                  {profile.fullName}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-aria-expanded/account:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={10}
                className="min-w-72 p-1.5"
              >
                <div className="relative animate-os-fade-in overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-3">
                  <div className="pointer-events-none absolute -right-6 -top-8 size-20 rounded-full bg-primary/10 blur-2xl" />
                  <div className="relative flex items-center gap-3">
                    <span className="relative shrink-0">
                      <UserAvatar
                        src={profile.avatarUrl}
                        initials={initials}
                        className="size-10 shadow-md ring-2 ring-background/80"
                        fallbackClassName="text-sm"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 size-3 animate-os-status-pulse rounded-full border-2 border-popover bg-emerald-500" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold leading-tight">
                        {profile.fullName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                        <ShieldCheck className="size-2.5" />
                        Administrator
                      </span>
                    </div>
                  </div>
                </div>
                <DropdownMenuSeparator className="my-1.5" />
                <DropdownMenuItem
                  onClick={() => navigate("/admin/profile")}
                  className="animate-os-menu-item-in px-2 py-2"
                  style={{ animationDelay: "50ms" }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/80 text-muted-foreground shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-background group-data-[highlighted]/dropdown-menu-item:text-foreground">
                    <User className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">
                      Your profile
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      Account details & permissions
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate("/")}
                  className="animate-os-menu-item-in px-2 py-2"
                  style={{ animationDelay: "90ms" }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/80 text-muted-foreground shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-background group-data-[highlighted]/dropdown-menu-item:text-foreground">
                    <ExternalLink className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">
                      Public site
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      Open the learner experience
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1.5" />
                <DropdownMenuItem
                  variant="destructive"
                  className="animate-os-menu-item-in px-2 py-2"
                  style={{ animationDelay: "130ms" }}
                  onClick={() => void handleSignOut()}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-destructive/15">
                    <LogOut className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">
                      Sign out
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-destructive/70">
                      End this admin session
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 -translate-x-1 text-destructive/70 opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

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
          <div className="animate-os-slide-down border-y border-border/60 bg-background/95 backdrop-blur-md md:hidden">
            <nav className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-3">
              {ADMIN_NAV.map((item, index) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    style={{ animationDelay: `${index * 45}ms` }}
                    className={({ isActive }) =>
                      cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "animate-os-fade-up justify-start gap-2",
                        isActive && "bg-muted text-foreground",
                      )
                    }
                  >
                    <Icon className="size-3.5" />
                    {item.label}
                  </NavLink>
                );
              })}

              <div className="mt-2 flex flex-col gap-1 border-t border-border/60 pt-2">
                <div className="flex items-center gap-2.5 px-2 pb-1.5">
                  <span className="relative shrink-0">
                    <UserAvatar
                      src={profile.avatarUrl}
                      initials={initials}
                      className="size-8 shadow-sm ring-2 ring-background/80"
                      fallbackClassName="text-[10px]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 size-2 animate-os-status-pulse rounded-full border-2 border-background bg-emerald-500" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">
                      {profile.fullName}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <Link
                  to="/admin/profile"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start gap-2",
                  )}
                >
                  <User className="size-3.5" />
                  Your profile
                </Link>
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start gap-2",
                  )}
                >
                  <ExternalLink className="size-3.5" />
                  Public site
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-1 justify-start"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="size-3.5" />
                  Sign out
                </Button>
              </div>
            </nav>
          </div>
        ) : null}
      </TopBar>

      <main className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          <div className="mb-5 flex animate-os-fade-in items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            <span>Admin console</span>
            <ChevronRight className="size-3" />
            <span className="font-medium text-foreground">{section.label}</span>
          </div>
          <div key={pathname} className="animate-os-fade-in">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="border-t border-border/60 bg-background">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS.learn · Admin console</p>
          <p className="truncate">
            Signed in as{" "}
            <span className="font-medium text-foreground">{user.email}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
