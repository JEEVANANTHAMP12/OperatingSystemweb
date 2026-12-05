import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Cpu,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Award,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { TopBar } from "@/src/components/top-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { topNavLinkClass } from "@/lib/nav";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  section: "dashboard" | "learn";
};

export function AppHeader({ section }: AppHeaderProps) {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { user, profile, initials, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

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
          active: section === "dashboard" && !pathname.startsWith("/admin"),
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
      <div className="mx-auto grid h-14 w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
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
        <nav className="hidden items-center justify-center md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={topNavLinkClass(item.active)}
            >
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
                  className="group/account hidden h-9 cursor-pointer items-center gap-2 rounded-full pl-1 pr-2 outline-none sm:flex"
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
            <DropdownMenuContent
              align="end"
              sideOffset={10}
              className="min-w-72 p-1.5"
            >
              <div className="relative animate-os-fade-in overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-3">
                <div className="pointer-events-none absolute -right-6 -top-8 size-20 rounded-full bg-primary/10 blur-2xl" />
                <div className="relative flex items-center gap-3">
                  <span className="relative shrink-0">
                    <UserAvatar
                      src={profile.avatarUrl}
                      initials={initials}
                      className="size-10 shadow-md ring-2 ring-background/80"
                      fallbackClassName="text-sm"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 size-3 animate-os-status-pulse rounded-full border-2 border-popover bg-emerald-500" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold leading-tight">
                      {profile.fullName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {isAdmin ? (
                        <>
                          <ShieldCheck className="size-2.5" />
                          Administrator
                        </>
                      ) : (
                        <>
                          <Award className="size-2.5" />
                          Learner
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
              <DropdownMenuSeparator className="my-1.5" />
              <DropdownMenuItem
                onClick={() => navigate("/profile")}
                className="animate-os-menu-item-in px-2 py-2"
                style={{ animationDelay: "50ms" }}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/80 text-muted-foreground shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-background group-data-[highlighted]/dropdown-menu-item:text-foreground">
                  <User className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">
                    Profile
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                    Account, progress & settings
                  </span>
                </span>
                <ChevronRight className="size-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
              </DropdownMenuItem>
              {isAdmin ? (
                <DropdownMenuItem
                  onClick={() => navigate("/admin")}
                  className="animate-os-menu-item-in px-2 py-2"
                  style={{ animationDelay: "90ms" }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/80 text-muted-foreground shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-background group-data-[highlighted]/dropdown-menu-item:text-foreground">
                    <ShieldCheck className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">
                      Admin console
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      Operations & user management
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() => navigate("/profile")}
                  className="animate-os-menu-item-in px-2 py-2"
                  style={{ animationDelay: "90ms" }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/80 text-muted-foreground shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-background group-data-[highlighted]/dropdown-menu-item:text-foreground">
                    <Award className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">
                      Certificates
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      Credentials & earned badges
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator className="my-1.5" />
              <DropdownMenuItem
                variant="destructive"
                onClick={handleSignOut}
                className="animate-os-menu-item-in px-2 py-2"
                style={{ animationDelay: "130ms" }}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive shadow-sm transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:scale-105 group-data-[highlighted]/dropdown-menu-item:bg-destructive/15">
                  <LogOut className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">
                    Sign out
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-normal text-destructive/70">
                    End this session
                  </span>
                </span>
                <ChevronRight className="size-3.5 -translate-x-1 text-destructive/70 opacity-0 transition-all duration-200 group-data-[highlighted]/dropdown-menu-item:translate-x-0 group-data-[highlighted]/dropdown-menu-item:opacity-100" />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-9 md:hidden",
            )}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="animate-os-slide-down border-y border-border/60 bg-background/95 backdrop-blur-md md:hidden">
          <nav className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4">
            {navItems.map((item, index) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${index * 45}ms` }}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "animate-os-fade-up justify-start gap-2",
                  item.active && "bg-muted text-foreground",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-1 border-t border-border/60 pt-3">
              <div className="flex items-center gap-2.5 px-2 pb-1.5 text-xs font-semibold">
                <span className="relative shrink-0">
                  <UserAvatar
                    src={profile.avatarUrl}
                    initials={initials}
                    className="size-8 shadow-sm ring-2 ring-background/80"
                    fallbackClassName="text-[10px]"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 size-2 animate-os-status-pulse rounded-full border-2 border-background bg-emerald-500" />
                </span>
                <span className="truncate">{profile.fullName}</span>
                {isAdmin ? (
                  <span className="rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    admin
                  </span>
                ) : null}
              </div>
              <Link
                to="/profile"
                onClick={() => setOpen(false)}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "justify-start gap-2",
                )}
              >
                <User className="size-3.5" />
                Profile
              </Link>
              {isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start gap-2",
                  )}
                >
                  <ShieldCheck className="size-3.5" />
                  Admin console
                </Link>
              ) : (
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "justify-start gap-2",
                  )}
                >
                  <Award className="size-3.5" />
                  Certificates
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                className="mt-1 justify-start"
                onClick={() => void handleSignOut()}
              >
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </TopBar>
  );
}
