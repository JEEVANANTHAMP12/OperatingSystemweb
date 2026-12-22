import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { AccountMenu } from "@/components/account-menu";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";
import { getLearnerRouteOrder } from "@/lib/nav";
import { DirectionalTransition } from "@/src/components/layout/DirectionalTransition";
import { MobileBottomNav } from "@/src/components/layout/MobileBottomNav";

export function ProtectedLayout() {
  const {
    user,
    profile,
    initials,
    isAdmin,
    loading,
    signingOut,
    signOut,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const section: "dashboard" | "learn" =
    location.pathname.startsWith("/learn") ||
    location.pathname.startsWith("/curriculum") ||
    location.pathname.startsWith("/challenge")
      ? "learn"
      : "dashboard";

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading your workspace...
        </div>
      </div>
    );
  }

  if (signingOut) {
    return <Navigate to="/login" replace />;
  }

  if (!user) {
    const callbackUrl = encodeURIComponent(
      `${location.pathname}${location.search}${location.hash}`,
    );
    return <Navigate to={`/login?callbackUrl=${callbackUrl}`} replace />;
  }

  // Admins run the operations console instead of the learner experience.
  if (isAdmin && section === "learn") {
    return <Navigate to="/admin" replace />;
  }

  if (isAdmin && section === "dashboard" && location.pathname === "/dashboard") {
    return <Navigate to="/admin" replace />;
  }

  const routeOrder = getLearnerRouteOrder(location.pathname);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#f6f7f9] font-['Nunito',system-ui,sans-serif] text-[#1f2430] dark:bg-background dark:text-foreground">
      {/* Slim learner header: brand + account menu (the old AppHeader is gone). */}
      <header className="sticky top-0 z-40 border-b border-solid border-[#e5e7eb] bg-white dark:border-border dark:bg-card">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/learn"
            aria-label="OSLearn home"
            className="flex shrink-0 items-center whitespace-nowrap rounded-[12px] transition-opacity hover:opacity-85"
          >
            <BrandLogo size="md" badge="Learner" />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            <AccountMenu
              fullName={profile.fullName}
              email={user.email}
              avatarUrl={profile.avatarUrl}
              initials={initials}
              isAdmin={isAdmin}
              context="learner"
              signingOut={signingOut}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-x-clip pb-20 md:pb-0">
        <DirectionalTransition routeKey={location.pathname} order={routeOrder}>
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
      </main>
      <MobileBottomNav />
    </div>
  );
}
