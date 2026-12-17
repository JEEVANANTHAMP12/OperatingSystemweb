import { useEffect } from "react";
import {
  BarChart3,
  ChevronRight,
  Cpu,
  LayoutDashboard,
  ServerCog,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { AccountMenu } from "@/components/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNavSheet } from "@/components/mobile-nav-sheet";
import {
  MobileBottomNav,
  type MobileNavItem,
} from "@/src/components/layout/MobileBottomNav";
import { NotFoundPage } from "@/src/pages/NotFoundPage";
import { TopBar } from "@/src/components/top-bar";
import { prefetchAdminConsole } from "@/lib/admin-prefetch";
import { useAuth } from "@/lib/auth-context";
import { landingNavLinkClass } from "@/lib/nav";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, end: false },
  { to: "/admin/system", label: "System", icon: ServerCog, end: false },
];

const ADMIN_MOBILE_NAV: MobileNavItem[] = ADMIN_NAV.map((item) => ({
  to: item.to,
  label: item.label,
  icon: item.icon,
  match: (pathname: string) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
}));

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

  if (!user || !isAdmin) {
    return <NotFoundPage />;
  }

  const section = pathname.startsWith("/admin/profile")
    ? { to: "/admin/profile", label: "Profile", icon: User, end: true }
    : (ADMIN_NAV.find((item) =>
        item.end ? pathname === item.to : pathname.startsWith(item.to),
      ) ?? ADMIN_NAV[0]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-muted/40">
      <TopBar>
        <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
          <Link
            to="/admin"
            className="group flex shrink-0 items-center justify-self-start gap-2 whitespace-nowrap text-foreground transition-opacity hover:opacity-85"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs transition-transform duration-300 ease-out group-hover:scale-[1.03]">
              <Cpu className="size-4" />
            </span>
            <span className="font-heading text-[17px] font-medium tracking-[-0.02em]">
              OS.learn
            </span>
            <span className="ml-1 hidden items-center gap-1.5 rounded-full border border-border/80 bg-secondary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-foreground sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Admin
            </span>
          </Link>

          <nav
            aria-label="Admin navigation"
            className="hidden items-center justify-center gap-6 whitespace-nowrap md:flex xl:gap-7"
          >
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => landingNavLinkClass(isActive)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center justify-self-end gap-2 whitespace-nowrap">
            <ThemeToggle />

            <AccountMenu
              fullName={profile.fullName}
              email={user.email}
              avatarUrl={profile.avatarUrl}
              initials={initials}
              isAdmin={isAdmin}
              context="admin"
              onSignOut={handleSignOut}
            />

            <MobileNavSheet
              brandTo="/admin"
              badgeText="Admin"
              links={[
                ...ADMIN_NAV.map((item) => ({
                  label: item.label,
                  to: item.to,
                  active: item.end
                    ? pathname === item.to
                    : pathname.startsWith(item.to),
                })),
                {
                  label: "Profile",
                  to: "/admin/profile",
                  active: pathname.startsWith("/admin/profile"),
                },
                {
                  label: "Public site",
                  to: "/",
                  active: false,
                },
              ]}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </TopBar>

      <main className="flex-1 pb-20 md:pb-0">
        <div className="mx-auto w-full max-w-none px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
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

      <footer className="border-t border-border/60 bg-background pb-16 md:pb-0">
        <div className="mx-auto flex w-full max-w-none flex-col gap-1 px-4 py-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS.learn · Admin console</p>
          <p className="truncate">
            Signed in as{" "}
            <span className="font-medium text-foreground">{user.email}</span>
          </p>
        </div>
      </footer>

      <MobileBottomNav items={ADMIN_MOBILE_NAV} />
    </div>
  );
}
