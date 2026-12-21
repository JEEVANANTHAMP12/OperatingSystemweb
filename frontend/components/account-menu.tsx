import {
  Award,
  ChevronRight,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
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
            aria-label={`${fullName} account menu`}
            title={fullName}
            className="group/account flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full p-0 outline-none transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-[#58cc02]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        }
      >
        <UserAvatar
          src={avatarUrl}
          initials={initials}
          className="size-9 font-['Nunito',system-ui,sans-serif] ring-2 ring-[#cdeeb0] shadow-xs transition-[box-shadow,transform] duration-200 group-hover/account:ring-[#58cc02] group-data-[popup-open]/account:ring-[#58cc02] dark:ring-emerald-500/35 dark:group-hover/account:ring-emerald-400"
          fallbackClassName="font-['Nunito',system-ui,sans-serif] text-[13px] font-extrabold"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[268px] font-['Nunito',system-ui,sans-serif]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-secondary/75 p-3">
              <UserAvatar
                src={avatarUrl}
                initials={initials}
                className="size-10 shrink-0 font-['Nunito',system-ui,sans-serif] ring-2 ring-card shadow-xs"
                fallbackClassName="font-['Nunito',system-ui,sans-serif] text-sm font-extrabold"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[14px] font-extrabold leading-tight text-foreground">
                    {fullName}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold text-accent-foreground">
                    {isAdmin ? "Admin" : "Learner"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] font-semibold text-muted-foreground">
                  {email ?? "Signed-in account"}
                </p>
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Website navigation */}
        <DropdownMenuGroup className="space-y-0.5">
          <DropdownMenuLabel className="px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase">
            Website
          </DropdownMenuLabel>

          <DropdownMenuItem className="font-bold" onClick={() => navigate(profilePath)}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
              <User className="size-3.5" />
            </span>
            <span className="flex-1">Profile</span>
            <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
          </DropdownMenuItem>

          {context === "learner" && !isAdmin ? (
            <DropdownMenuItem className="font-bold" onClick={() => navigate("/profile#certificates")}>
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
          <DropdownMenuLabel className="px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase">
            Account
          </DropdownMenuLabel>

          <DropdownMenuItem className="font-bold" onClick={() => navigate("/reset-password")}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors group-data-[highlighted]/dropdown-menu-item:bg-card group-data-[highlighted]/dropdown-menu-item:text-primary">
              <KeyRound className="size-3.5" />
            </span>
            <span className="flex-1">Change password</span>
            <ChevronRight className="size-3.5 text-muted-foreground/70 transition-transform duration-150 group-data-[highlighted]/dropdown-menu-item:translate-x-0.5 group-data-[highlighted]/dropdown-menu-item:text-foreground" />
          </DropdownMenuItem>

          <DropdownMenuItem
            className="font-bold"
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
          className="font-bold"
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
