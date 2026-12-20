import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/lib/auth-context";
import { getLearnerRouteOrder } from "@/lib/nav";
import { DirectionalTransition } from "@/src/components/layout/DirectionalTransition";
import { MobileBottomNav } from "@/src/components/layout/MobileBottomNav";

export function ProtectedLayout() {
  const { user, isAdmin, loading, signingOut } = useAuth();
  const location = useLocation();
  const section: "dashboard" | "learn" =
    location.pathname.startsWith("/learn") ||
    location.pathname.startsWith("/curriculum") ||
    location.pathname.startsWith("/challenge")
      ? "learn"
      : "dashboard";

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
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <AppHeader section={section} />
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
