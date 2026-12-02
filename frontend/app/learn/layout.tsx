import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser, getInitials, getProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/learn");
  }

  const profile = await getProfile(user);

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader
        displayName={profile.fullName}
        initials={getInitials(profile.fullName)}
        section="learn"
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
