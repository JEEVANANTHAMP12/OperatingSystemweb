import { KeyRound, Loader2, LogOut, Moon, Sun, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useTheme } from "@/components/theme-context";
import { formatDate, formatRelative } from "@/lib/format";
import { DetailRow } from "@/src/components/profile/DetailRow";

type AccountSettingsCardProps = {
  email: string | null;
  provider: string;
  verified: boolean;
  memberSince: string | null;
  lastSignIn: string | null;
  userId: string;
  signingOut: boolean;
  onEditClick: () => void;
  onSignOut: () => void | Promise<void>;
};

export function AccountSettingsCard({
  email,
  provider,
  verified,
  memberSince,
  lastSignIn,
  userId,
  signingOut,
  onEditClick,
  onSignOut,
}: AccountSettingsCardProps) {
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
          <User className="size-4.5 text-[#1cb0f6]" aria-hidden="true" />
          Account details
        </h2>
        <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
          Your learner identity details reported by Supabase Auth.
        </p>

        <dl className="mt-5 space-y-3">
          <DetailRow label="Email" value={email ?? "—"} />
          <DetailRow
            label="Role"
            value={
              <span className="inline-flex rounded-full bg-[#eefbe3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
                Learner
              </span>
            }
          />
          <DetailRow
            label="Authentication"
            value={<span className="capitalize">{provider}</span>}
          />
          <DetailRow
            label="Status"
            value={verified ? "Email verified" : "Verification pending"}
          />
          <DetailRow label="Member since" value={formatDate(memberSince)} />
          <DetailRow label="Last sign-in" value={formatRelative(lastSignIn)} />
          <DetailRow label="Account ID" value={userId} mono />
        </dl>
      </section>

      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <h2 className="text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
          Quick settings
        </h2>
        <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
          Manage your profile, password, and appearance.
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onEditClick}
            className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/60 px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] hover:bg-white dark:border-border dark:bg-secondary/35 dark:text-foreground"
          >
            <User className="size-4 text-[#58cc02]" />
            Edit name &amp; avatar
          </button>

          <button
            type="button"
            onClick={() => navigate("/reset-password")}
            className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/60 px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:border-[#1cb0f6] hover:bg-white dark:border-border dark:bg-secondary/35 dark:text-foreground"
          >
            <KeyRound className="size-4 text-[#1cb0f6]" />
            Change password
          </button>

          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="flex h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/60 px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:border-[#d1d5db] hover:bg-white dark:border-border dark:bg-secondary/35 dark:text-foreground"
          >
            <span className="flex items-center gap-3">
              {isDark ? (
                <Sun className="size-4 text-[#ffc800]" />
              ) : (
                <Moon className="size-4 text-muted-foreground" />
              )}
              {isDark ? "Switch to light mode" : "Switch to dark mode"}
            </span>
          </button>

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void onSignOut()}
            className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-2 border-[#fecdca] bg-[#fef3f2] px-4 text-[14px] font-extrabold text-[#b42318] transition-colors hover:bg-[#fee4e2] disabled:opacity-60 dark:border-destructive/40 dark:bg-destructive/15 dark:text-destructive"
          >
            {signingOut ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </section>
    </div>
  );
}
