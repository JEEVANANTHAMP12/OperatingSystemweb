import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Cpu,
  Layers,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  User,
  Award,
  ChevronDown,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { TopBar } from "@/src/components/top-bar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { topNavLinkClass } from "@/lib/nav";
import { useAuth } from "@/lib/auth-context";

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
        icon: ShieldCheck,
        active: pathname.startsWith("/admin"),
      },
      {
        href: "/profile",
        label: "Profile",
        icon: User,
        active: pathname === "/profile",
      },
    ]
    : [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        active:
          section === "dashboard" &&
          pathname === "/dashboard",
      },
      {
        href: "/learn",
        label: "Learn",
        icon: BookOpen,
        active: section === "learn" && pathname.startsWith("/learn"),
      },
      {
        href: "/curriculum",
        label: "Curriculum",
        icon: Layers,
        active: pathname.startsWith("/curriculum"),
      },
    ];

  return (
    <TopBar>
      <div className="mx-auto flex h-14 w-full max-w-none items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link
          to={isAdmin ? "/admin" : "/dashboard"}
          className="group flex items-center justify-self-start gap-2.5 text-sm font-semibold tracking-tight"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform duration-300 ease-out group-hover:scale-[1.03]">
            <Cpu className="size-3.5" />
          </span>
          <span>
            OS<span className="text-muted-foreground">.learn</span>
          </span>
        </Link>
        <nav className="hidden items-center justify-center gap-1 rounded-full border border-border/60 bg-muted/30 p-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              aria-current={item.active ? "page" : undefined}
              className={topNavLinkClass(
                item.active,
                `h-9 gap-2 rounded-full px-3 text-xs after:hidden ${
                  item.active
                    ? "bg-background text-foreground shadow-sm"
                    : "hover:bg-background/60"
                }`,
              )}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-1.5">
          <ThemeToggle />

          {/* User profile dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="Account menu"
                  className="group/account flex h-9 cursor-pointer items-center gap-2 rounded-full pl-1 pr-2 outline-none transition-colors hover:bg-muted/60"
                />
              }
            >
              <UserAvatar
                src={profile.avatarUrl}
                initials={initials}
                className="size-7 ring-1 ring-border/60 transition-[box-shadow,transform] duration-200 group-hover/account:ring-foreground/20 group-focus-visible/account:ring-2 group-focus-visible/account:ring-ring/50 group-focus-visible/account:ring-offset-2 group-focus-visible/account:ring-offset-background"
                fallbackClassName="text-[10px]"
              />
              <span className="hidden max-w-28 truncate text-[13px] font-medium text-foreground/80 transition-colors group-hover/account:text-foreground lg:block">
                {profile.fullName}
              </span>
              <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-aria-expanded/account:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-2 py-1.5 font-normal">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar
                      src={profile.avatarUrl}
                      initials={initials}
                      className="size-8 ring-1 ring-border/70"
                      fallbackClassName="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium leading-tight text-foreground">
                        {profile.fullName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {user?.email}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        {isAdmin ? "Administrator" : "Learner"}
                      </p>
                    </div>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => navigate("/profile")}>
                  <User />
                  <span>Profile</span>
                </DropdownMenuItem>
                {isAdmin ? (
                  <DropdownMenuItem onClick={() => navigate("/admin")}>
                    <ShieldCheck />
                    <span>Admin console</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={() => navigate("/profile#certificates")}
                  >
                    <Award />
                    <span>Certificates</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                <LogOut />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        </div>
      </div>

    </TopBar>
  );
}
