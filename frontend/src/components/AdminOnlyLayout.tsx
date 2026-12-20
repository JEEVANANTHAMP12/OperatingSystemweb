import { Suspense, useEffect } from "react";
import {
  BarChart3,
  ChevronRight,
  LayoutDashboard,
  Loader2,
  Mail,
  ServerCog,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { MotionConfig } from "motion/react";

import { AccountMenu } from "@/components/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNavSheet } from "@/components/mobile-nav-sheet";
import { DirectionalTransition } from "@/src/components/layout/DirectionalTransition";
import {
  MobileBottomNav,
  type MobileNavItem,
} from "@/src/components/layout/MobileBottomNav";
import { NotFoundPage } from "@/src/pages/NotFoundPage";
import { prefetchAdminConsole } from "@/lib/admin-prefetch";
import { useAuth } from "@/lib/auth-context";
import { getAdminRouteOrder } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, end: false },
  { to: "/admin/emails", label: "Emails", icon: Mail, end: false },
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
    signingOut,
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
    navigate("/login", { replace: true });
  }

  if (loading || signingOut) {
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
    return <Navigate to="/" replace />;
  }

  if (!isAdmin) {
    return <NotFoundPage />;
  }

  const section = pathname.startsWith("/admin/profile")
    ? { to: "/admin/profile", label: "Profile", icon: User, end: true }
    : (ADMIN_NAV.find((item) =>
        item.end ? pathname === item.to : pathname.startsWith(item.to),
      ) ?? ADMIN_NAV[0]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#f6f7f9] font-['Nunito',system-ui,sans-serif] text-[#1f2430] dark:bg-background dark:text-foreground">
      <header className="sticky top-0 z-40 border-b border-solid border-[#e5e7eb] bg-white dark:border-border dark:bg-card">
        <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
          <Link
            to="/admin"
            aria-label="OS 101 Admin"
            className="flex shrink-0 items-center justify-self-start gap-2.5 whitespace-nowrap transition-opacity hover:opacity-85"
          >
            <span className="font-['Nunito',system-ui,sans-serif] text-[22px] font-extrabold leading-[28px] text-[#3c8c02] dark:text-emerald-400">
              OS 101
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-[#eefbe3] px-2.5 py-0.5 text-[12px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-[#58cc02]" />
              Admin
            </span>
          </Link>

          <MotionConfig reducedMotion="user">
            <nav
              aria-label="Admin navigation"
              className="hidden items-center justify-center gap-1 whitespace-nowrap md:flex"
            >
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3.5 py-2 text-[14px] font-extrabold transition-colors duration-150",
                      isActive
                        ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300"
                        : "text-[#4b5263] hover:bg-[#f6f7f9] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </MotionConfig>

          <div className="flex shrink-0 items-center justify-self-end gap-2 whitespace-nowrap">
            <ThemeToggle />

            <AccountMenu
              fullName={profile.fullName}
              email={user.email}
              avatarUrl={profile.avatarUrl}
              initials={initials}
              isAdmin={isAdmin}
              context="admin"
              signingOut={signingOut}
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
              ]}
              signingOut={signingOut}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-x-clip pb-20 md:pb-0">
        <div className="mx-auto w-full max-w-[1380px] px-4 py-7 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
            <ShieldCheck className="size-4 text-[#58cc02]" />
            <span>Admin console</span>
            <ChevronRight className="size-3.5" />
            <span className="font-extrabold text-[#1f2430] dark:text-foreground">
              {section.label}
            </span>
          </div>
          <DirectionalTransition
            routeKey={pathname}
            order={getAdminRouteOrder(pathname)}
          >
            <Suspense
              fallback={
                <div className="flex min-h-[45vh] items-center justify-center text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Loading...
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </DirectionalTransition>
        </div>
      </main>

      <footer className="border-t border-solid border-[#e5e7eb] bg-white pb-16 dark:border-border dark:bg-card md:pb-0">
        <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-1 px-4 py-4 text-[12px] font-semibold text-[#6b7280] dark:text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS.learn · Admin console</p>
          <p className="truncate">
            Signed in as{" "}
            <span className="font-extrabold text-[#1f2430] dark:text-foreground">
              {user.email}
            </span>
          </p>
        </div>
      </footer>

      <MobileBottomNav items={ADMIN_MOBILE_NAV} />
    </div>
  );
}
