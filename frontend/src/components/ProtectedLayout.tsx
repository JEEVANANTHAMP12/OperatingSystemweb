import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/lib/auth-context";
import { MobileBottomNav } from "@/src/components/layout/MobileBottomNav";

export function ProtectedLayout({
  section,
}: {
  section: "dashboard" | "learn";
}) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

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

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <AppHeader section={section} />
      <main className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>
      <MobileBottomNav />
    </div>
  );
}
