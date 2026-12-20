import { Link, useLocation, useNavigate } from "react-router-dom";
import { MotionConfig, motion } from "motion/react";

import { AccountMenu } from "@/components/account-menu";
import { MobileNavSheet } from "@/components/mobile-nav-sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { TopBar } from "@/src/components/top-bar";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  section: "dashboard" | "learn";
};

export function AppHeader({ section }: AppHeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, initials, isAdmin, signingOut, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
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
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link
          to={isAdmin ? "/admin" : "/dashboard"}
          aria-label="OSLearn Home"
          className="group flex shrink-0 items-end justify-self-start gap-0.5 whitespace-nowrap text-foreground transition-opacity hover:opacity-85"
        >
          <svg
            className="h-[30px] w-[26px] flex-none transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            viewBox="0 0 32 36"
            aria-hidden="true"
          >
            <path
              d="M16 3.2c7.6 0 12.6 5.4 12.6 13 0 8.1-5.3 13.1-12.9 13.1S3.4 24.2 3.4 16.6 8.6 3.2 16 3.2"
              fill="#2fa866"
            />
            <ellipse cx="12.2" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
            <ellipse cx="19.8" cy="15.6" rx="1.9" ry="2.3" fill="#1f2a24" />
            <path
              d="M13.4 21.2q2.6 2 5.2 0"
              fill="none"
              stroke="#1f2a24"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect x="5" y="32" width="22" height="3.2" rx="1.6" fill="#1f2a24" />
          </svg>
          <span className="pb-[3px] font-heading text-[22px] font-bold leading-[24px] tracking-[-0.01em]">
            SLearn
          </span>
        </Link>

        <MotionConfig reducedMotion="user">
          <nav
            aria-label="Workspace navigation"
            className="hidden items-center justify-center gap-6 whitespace-nowrap md:flex xl:gap-7"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 text-[14px] font-medium transition-colors duration-200",
                  item.active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {item.active ? (
                  <motion.span
                    layoutId="learner-nav-indicator"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-foreground"
                  />
                ) : null}
              </Link>
            ))}
          </nav>
        </MotionConfig>

        <div className="flex shrink-0 items-center justify-self-end gap-2 whitespace-nowrap">
          <ThemeToggle />

          <AccountMenu
            fullName={profile.fullName}
            email={user?.email}
            avatarUrl={profile.avatarUrl}
            initials={initials}
            isAdmin={isAdmin}
            context="learner"
            signingOut={signingOut}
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
            signingOut={signingOut}
            onSignOut={handleSignOut}
          />
        </div>
      </div>
    </TopBar>
  );
}
