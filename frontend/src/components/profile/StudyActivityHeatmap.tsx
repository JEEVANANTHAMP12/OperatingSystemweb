import { CalendarDays, Flame } from "lucide-react";

import { cn } from "@/lib/utils";
import type {
  ActivityHeatmapDay,
  StreakStats,
} from "@/src/components/profile/profile-metrics";

const LEVEL_CLASSES: Record<ActivityHeatmapDay["level"], string> = {
  0: "bg-[#f0f2f5] border-[#e5e7eb] dark:bg-muted/60 dark:border-border",
  1: "bg-[#cdeeb0] border-[#a8e076] dark:bg-emerald-900/60 dark:border-emerald-700/60",
  2: "bg-[#79e024] border-[#58cc02] dark:bg-emerald-600 dark:border-emerald-500",
  3: "bg-[#46a302] border-[#357a02] dark:bg-emerald-400 dark:border-emerald-300",
};

export function StudyActivityHeatmap({
  days,
  streak,
}: {
  days: ActivityHeatmapDay[];
  streak: StreakStats;
}) {
  return (
    <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            <CalendarDays className="size-4.5 text-[#58cc02]" aria-hidden="true" />
            Study activity
          </h2>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
            Your last 28 days of completed lessons and challenges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4d6] px-3 py-1 text-[12px] font-extrabold text-[#9a5b00] dark:bg-amber-500/15 dark:text-amber-300">
            <Flame className="size-3.5" aria-hidden="true" />
            {streak.current} day streak
          </span>
          <span className="inline-flex items-center rounded-full bg-[#eefbe3] px-3 py-1 text-[12px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/15 dark:text-emerald-300">
            Best: {streak.best}d
          </span>
        </div>
      </div>

      <div
        role="img"
        aria-label={`Study activity over the past 28 days. Current streak ${streak.current} days, best streak ${streak.best} days, ${streak.activeDays} active days total.`}
        className="mt-5 grid grid-cols-7 gap-2 sm:grid-cols-14"
      >
        {days.map((day) => (
          <div
            key={day.key}
            title={`${day.label}: ${day.count} ${day.count === 1 ? "activity" : "activities"}`}
            className={cn(
              "aspect-square rounded-[8px] border transition-transform duration-150 hover:scale-110",
              LEVEL_CLASSES[day.level],
              day.isToday && "ring-2 ring-[#1cb0f6] ring-offset-2 ring-offset-background",
            )}
          />
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-[11px] font-bold text-muted-foreground">
        <span>{days[0]?.label}</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3] as const).map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              className={cn("size-3 rounded-[4px] border", LEVEL_CLASSES[lvl])}
            />
          ))}
          <span>More</span>
        </div>
        <span>Today</span>
      </div>
    </section>
  );
}
