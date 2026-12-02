import { Loader2 } from "lucide-react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-footer";
import { useAuth } from "@/lib/auth-context";

export function ProtectedLayout({
  section,
}: {
  section: "dashboard" | "learn";
}) {
  const { user, loading } = useAuth();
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

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <AppHeader section={section} />
      <main className="flex-1">
        <Outlet />
      </main>
      {section === "dashboard" ? (
        <footer className="border-t border-border/60">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} OS Learn · Free forever</p>
            <Link to="/learn" className="hover:text-foreground">
              Continue the curriculum →
            </Link>
          </div>
        </footer>
      ) : (
        <SiteFooter />
      )}
    </div>
  );
}
