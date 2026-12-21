import {
  Award,
  Flame,
  GraduationCap,
  Sparkles,
  Trophy,
} from "lucide-react";

type ProfileStatsGridProps = {
  completedLessons: number;
  totalLessons: number;
  completedChallenges: number;
  currentStreak: number;
  bestStreak: number;
  totalXp: number;
  level: number;
  certificationsCount: number;
};

export function ProfileStatsGrid({
  completedLessons,
  totalLessons,
  completedChallenges,
  currentStreak,
  bestStreak,
  totalXp,
  level,
  certificationsCount,
}: ProfileStatsGridProps) {
  const stats = [
    {
      label: "Lessons",
      value: `${completedLessons}`,
      hint: `of ${totalLessons} completed`,
      icon: GraduationCap,
      chipBg: "bg-[#eefbe3] text-[#3c8c02] dark:bg-emerald-500/15 dark:text-emerald-300",
    },
    {
      label: "Streak",
      value: `${currentStreak}`,
      hint:
        bestStreak > 0
          ? `best ${bestStreak} ${bestStreak === 1 ? "day" : "days"}`
          : currentStreak === 1
            ? "day in a row"
            : "days in a row",
      icon: Flame,
      chipBg: "bg-[#fff4d6] text-[#d97706] dark:bg-amber-500/15 dark:text-amber-300",
    },
    {
      label: "Total XP",
      value: `${totalXp}`,
      hint: `level ${level}`,
      icon: Sparkles,
      chipBg: "bg-[#e6f6fe] text-[#0e7ac0] dark:bg-sky-500/15 dark:text-sky-300",
    },
    {
      label: "Challenges",
      value: `${completedChallenges}`,
      hint: "solved labs & quizzes",
      icon: Trophy,
      chipBg: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-500/15 dark:text-purple-300",
    },
    {
      label: "Certificates",
      value: `${certificationsCount}`,
      hint: "modules certified",
      icon: Award,
      chipBg: "bg-[#fef2f2] text-[#dc2626] dark:bg-rose-500/15 dark:text-rose-300",
    },
  ];

  return (
    <section
      aria-label="Learner statistics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="flex flex-col gap-3 rounded-[20px] border-2 border-[#e5e7eb] border-b-4 bg-white p-4 dark:border-border dark:bg-card"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold uppercase tracking-wide text-muted-foreground">
                {stat.label}
              </span>
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${stat.chipBg}`}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
            </div>
            <div>
              <p className="text-[26px] font-extrabold leading-none text-[#1f2430] tabular-nums dark:text-foreground">
                {stat.value}
              </p>
              <p className="mt-1.5 text-[12px] font-semibold text-muted-foreground">
                {stat.hint}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
