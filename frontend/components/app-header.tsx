import { Link, useLocation, useNavigate } from "react-router-dom";
import { Cpu } from "lucide-react";

import { AccountMenu } from "@/components/account-menu";
import { MobileNavSheet } from "@/components/mobile-nav-sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { TopBar } from "@/src/components/top-bar";
import { useAuth } from "@/lib/auth-context";
import { landingNavLinkClass } from "@/lib/nav";

type AppHeaderProps = {
  section: "dashboard" | "learn";
};

export function AppHeader({ section }: AppHeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, initials, isAdmin, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  const navItems = isAdmin
    ? [
        {
          href: "/admin",
          label: "Admin console",
          active: pathname.startsWith("/admin"),
        },
        {
          href: "/profile",
          label: "Profile",
          active: pathname === "/profile",
        },
      ]
    : [
        {
          href: "/dashboard",
          label: "Dashboard",
          active: section === "dashboard" && pathname === "/dashboard",
        },
        {
          href: "/learn",
          label: "Learn",
          active: section === "learn" && pathname.startsWith("/learn"),
        },
        {
          href: "/curriculum",
          label: "Curriculum",
          active: pathname.startsWith("/curriculum"),
        },
      ];

  return (
    <TopBar>
      <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link
          to={isAdmin ? "/admin" : "/dashboard"}
          className="group flex shrink-0 items-center justify-self-start gap-2 whitespace-nowrap text-foreground transition-opacity hover:opacity-85"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs transition-transform duration-300 ease-out group-hover:scale-[1.03]">
            <Cpu className="size-4" />
          </span>
          <span className="font-heading text-[17px] font-medium tracking-[-0.02em]">
            OS.learn
          </span>
        </Link>

        <nav
          aria-label="Workspace navigation"
          className="hidden items-center justify-center gap-6 whitespace-nowrap md:flex xl:gap-7"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              aria-current={item.active ? "page" : undefined}
              className={landingNavLinkClass(item.active)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center justify-self-end gap-2 whitespace-nowrap">
          <ThemeToggle />

          <AccountMenu
            fullName={profile.fullName}
            email={user?.email}
            avatarUrl={profile.avatarUrl}
            initials={initials}
            isAdmin={isAdmin}
            context="learner"
            onSignOut={handleSignOut}
          />

          <MobileNavSheet
            brandTo={isAdmin ? "/admin" : "/dashboard"}
            badgeText={isAdmin ? "Admin" : undefined}
            links={[
              ...navItems.map((item) => ({
                label: item.label,
                to: item.href,
                active: item.active,
              })),
              ...(!isAdmin
                ? [
                    {
                      label: "Profile",
                      to: "/profile",
                      active: pathname === "/profile",
                    },
                  ]
                : []),
            ]}
            onSignOut={handleSignOut}
          />
        </div>
      </div>
    </TopBar>
  );
}
