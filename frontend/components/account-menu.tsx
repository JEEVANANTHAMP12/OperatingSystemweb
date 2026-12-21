import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { UserAvatar } from "@/components/user-avatar";
import { useTheme } from "@/components/theme-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type AccountMenuProps = {
  fullName: string;
  email: string | null | undefined;
  avatarUrl: string | null;
  initials: string;
  isAdmin: boolean;
  context?: "learner" | "admin";
  signingOut?: boolean;
  onSignOut: () => void | Promise<void>;
};

/**
 * Shared polished account popover dropdown for both learner and admin headers.
 * Tapping the profile icon reveals the site navigation ("Website"), account
 * actions ("Account"), and sign out.
 */
export function AccountMenu({
  fullName,
  email,
  avatarUrl,
  initials,
  isAdmin,
  context = "learner",
  signingOut = false,
  onSignOut,
}: AccountMenuProps) {
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const profilePath = context === "admin" ? "/admin/profile" : "/profile";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Account menu"
            className="group/account flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border/80 bg-card/85 pl-1 pr-2.5 shadow-2xs outline-none transition-all duration-200 hover:border-primary/40 hover:bg-secondary data-[popup-open]:border-primary/45 data-[popup-open]:bg-secondary"
          />
        }
      >
        <UserAvatar
          src={avatarUrl}
          initials={initials}
          className="size-7 ring-2 ring-primary/25 transition-[box-shadow,transform] duration-200 group-hover/account:ring-primary/60 group-focus-visible/account:ring-2 group-focus-visible/account:ring-ring/50 group-focus-visible/account:ring-offset-2 group-focus-visible/account:ring-offset-background"
          fallbackClassName="text-[10px]"
        />
        <span className="hidden max-w-28 truncate text-[13px] font-medium text-foreground/85 transition-colors group-hover/account:text-foreground lg:block">
          {fullName}
        </span>
        <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-aria-expanded/account:rotate-180 group-data-[popup-open]/account:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={10} className="w-[264px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-secondary/75 p-3">
              <UserAvatar
                src={avatarUrl}
                initials={initials}
                className="size-9 shrink-0 ring-2 ring-card shadow-xs"
                fallbackClassName="text-xs"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
                    {fullName}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                    {isAdmin ? "Admin" : "Learner"}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {email ?? "Signed-in account"}
                </p>
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Website navigation */}
        <DropdownMenuGroup className="space-y-0.5">
          <DropdownMenuLabel className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase">
            Website
          </DropdownMenuLabel>

          {context === "learner" ? (
            <DropdownMenuItem onClick={() => navigate("/learn")}>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
                <BookOpen className="size-3.5" />
              </span>
              <span className="flex-1">Learn</span>
              <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
            </DropdownMenuItem>
          ) : null}

          {isAdmin ? (
            <DropdownMenuItem onClick={() => navigate("/admin")}>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
                <ShieldCheck className="size-3.5" />
              </span>
              <span className="flex-1">Admin console</span>
              <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
            </DropdownMenuItem>
          ) : null}

          <DropdownMenuItem onClick={() => navigate(profilePath)}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
              <User className="size-3.5" />
            </span>
            <span className="flex-1">Profile</span>
            <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
          </DropdownMenuItem>

          {context === "learner" && !isAdmin ? (
            <DropdownMenuItem onClick={() => navigate("/profile#certificates")}>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
                <Award className="size-3.5" />
              </span>
              <span className="flex-1">Certificates</span>
              <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Account actions */}
        <DropdownMenuGroup className="space-y-0.5">
          <DropdownMenuLabel className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase">
            Account
          </DropdownMenuLabel>

          <DropdownMenuItem onClick={() => navigate("/reset-password")}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
              <KeyRound className="size-3.5" />
            </span>
            <span className="flex-1">Change password</span>
            <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
              {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </span>
            <span className="flex-1">{isDark ? "Light mode" : "Dark mode"}</span>
            <span
              aria-hidden="true"
              className={cn(
                "relative h-[18px] w-8 shrink-0 rounded-full transition-colors duration-200",
                isDark ? "bg-primary" : "bg-muted-foreground/30",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-3.5 rounded-full bg-white shadow-xs transition-all duration-200",
                  isDark ? "left-4" : "left-0.5",
                )}
              />
            </span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onClick={() => void onSignOut()}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            {signingOut ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <LogOut className="size-3.5" />
            )}
          </span>
          <span className="flex-1">{signingOut ? "Signing out…" : "Sign out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
