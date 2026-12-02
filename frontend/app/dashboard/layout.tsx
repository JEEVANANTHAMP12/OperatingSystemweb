import Link from "next/link";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { getCurrentUser, getInitials, getProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const profile = await getProfile(user);

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader
        displayName={profile.fullName}
        initials={getInitials(profile.fullName)}
        section="dashboard"
      />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} OS Learn · Free forever</p>
          <Link href="/learn" className="hover:text-foreground">
            Continue the curriculum →
          </Link>
        </div>
      </footer>
    </div>
  );
}
