import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Edit,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { getInitials } from "@/lib/auth-context";
import { formatDate, formatRelative } from "@/lib/format";
import { levelProgressPct, xpForNextLevel } from "@/lib/xp";
import type { NextLessonTarget } from "@/src/components/profile/profile-metrics";

type ProfileHeroProps = {
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  memberSince: string | null;
  lastSignIn: string | null;
  verified: boolean;
  isAdmin: boolean;
  level: number;
  totalXp: number;
  nextLesson: NextLessonTarget | null;
  onEditClick: () => void;
};

export function ProfileHero({
  displayName,
  email,
  avatarUrl,
  memberSince,
  lastSignIn,
  verified,
  isAdmin,
  level,
  totalXp,
  nextLesson,
  onEditClick,
}: ProfileHeroProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  const progressPct = Math.round(levelProgressPct(totalXp));
  const resumeHref = nextLesson ? `/learn/${nextLesson.lesson.slug}` : "/learn";

  return (
    <section className="animate-os-fade-up overflow-hidden rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white shadow-xs dark:border-border dark:bg-card">
      <div className="relative h-24 bg-gradient-to-r from-[#eefbe3] via-[#dff7ca] to-[#cbeeb0] sm:h-28 dark:from-[#122016] dark:via-[#16291b] dark:to-[#1d3524]">
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-10 size-40 rounded-full bg-[#58cc02]/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -left-6 bottom-0 size-28 rounded-full bg-[#1cb0f6]/12 blur-2xl"
        />
      </div>

      <div className="relative z-10 px-5 pb-6 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <div className="-mt-11 grid size-[88px] shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#58cc02] to-[#3c8c02] font-['Nunito',system-ui,sans-serif] text-[28px] font-extrabold text-white shadow-md dark:border-card">
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={`${displayName} avatar`}
                  onError={() => setAvatarFailed(true)}
                  className="size-full object-cover"
                />
              ) : (
                getInitials(displayName)
              )}
            </div>

            <div className="min-w-0 pt-1 sm:pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-['Nunito',system-ui,sans-serif] text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[#1f2430] sm:text-[32px] dark:text-foreground">
                  {displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eefbe3] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
                  {isAdmin ? (
                    <ShieldCheck className="size-3" />
                  ) : (
                    <Sparkles className="size-3" />
                  )}
                  {isAdmin ? "Administrator" : "Learner"}
                </span>
                {verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#cdeeb0] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#2b6b00] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <BadgeCheck className="size-3.5 text-[#58cc02]" />
                    Verified
                  </span>
                ) : null}
              </div>

              <p className="mt-1 truncate text-[14px] font-semibold text-muted-foreground">
                {email ?? "No email on file"}
              </p>
              <p className="mt-0.5 text-[12px] font-semibold text-muted-foreground">
                Member since {formatDate(memberSince)}
                {lastSignIn ? ` · active ${formatRelative(lastSignIn)}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 pb-0.5">
            {!isAdmin ? (
              <Link
                to={resumeHref}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[14px] border-b-4 border-[#46a302] bg-[#58cc02] px-5 text-[14px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2"
              >
                {nextLesson ? "Continue learning" : "Review course"}
                <ArrowRight className="size-4" />
              </Link>
            ) : null}

            <button
              type="button"
              onClick={onEditClick}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-[#e5e7eb] border-b-4 bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-all duration-150 hover:border-[#d1d5db] hover:bg-[#f6f7f9] active:translate-y-[2px] active:border-b-2 dark:border-border dark:bg-secondary dark:text-foreground dark:hover:bg-secondary/80"
            >
              <Edit className="size-4" />
              Edit profile
            </button>
          </div>
        </div>

        {!isAdmin ? (
          <div className="mt-6 rounded-[18px] border-2 border-[#e5e7eb] bg-[#f6f7f9] p-4 dark:border-border dark:bg-secondary/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 items-center rounded-full bg-[#1cb0f6] px-3 text-[12px] font-extrabold text-white">
                  Level {level}
                </span>
                <span className="text-[13px] font-bold text-[#1f2430] dark:text-foreground">
                  {totalXp} total XP
                </span>
              </div>
              <span className="text-[12px] font-bold text-muted-foreground tabular-nums">
                {xpForNextLevel(totalXp)} XP to Level {level + 1}
              </span>
            </div>

            <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#58cc02] to-[#79e024] transition-all duration-700"
                style={{ width: `${Math.max(progressPct, totalXp > 0 ? 4 : 0)}%` }}
              />
            </div>

            {nextLesson ? (
              <p className="mt-2.5 truncate text-[12px] font-semibold text-muted-foreground">
                Up next:{" "}
                <Link
                  to={`/learn/${nextLesson.lesson.slug}`}
                  className="font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
                >
                  {nextLesson.lesson.title}
                </Link>{" "}
                ({nextLesson.module.title})
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
