import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Flame,
  Folder,
  Lock,
  Map,
  Monitor,
  Network,
  Play,
  RotateCw,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";

import { DashboardHeroArt } from "@/src/components/dashboard/DashboardHeroArt";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { getDashboard } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import { formatRelative } from "@/lib/format";
import type { DashboardData, DashboardModuleSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const MODULE_ICONS = [Monitor, Settings, Cpu, Folder, Lock, Network];

const MODULE_TONES = [
  "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
  "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
  "bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400",
  "bg-orange-500/10 text-orange-600 ring-orange-500/20 dark:text-orange-400",
  "bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400",
  "bg-cyan-500/10 text-cyan-600 ring-cyan-500/20 dark:text-cyan-400",
];

const STAT_TONES = [
  "bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400",
  "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
  "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
  "bg-orange-500/10 text-orange-600 ring-orange-500/20 dark:text-orange-400",
];

function firstName(value: string): string {
  return value.trim().split(/\s+/)[0] || "Learner";
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function moduleHref(module: DashboardModuleSummary): string {
  return module.nextLessonSlug
    ? `/learn/${module.nextLessonSlug}`
    : "/learn#curriculum";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="h-60 animate-pulse rounded-3xl border border-border/60 bg-muted/40" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-2xl border border-border/60 bg-muted/40"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-56 animate-pulse rounded-2xl border border-border/60 bg-muted/40 lg:col-span-2" />
        <div className="h-56 animate-pulse rounded-2xl border border-border/60 bg-muted/40" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { profile, accessToken } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getDashboard(accessToken)
      .then((nextData) => {
        if (active) setData(nextData);
      })
      .catch((nextError: unknown) => {
        if (!active) return;
        setError(
          nextError instanceof Error
            ? nextError.message
            : "Unable to load your dashboard.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, reloadKey]);

  if (loading && !data) {
    return (
      <div className="mx-auto w-full max-w-none px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <DashboardSkeleton />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto flex w-full max-w-none flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <RotateCw className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Dashboard unavailable
        </h1>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{error}</p>
        <div className="mt-5 flex items-center gap-3">
          <Button onClick={() => setReloadKey((value) => value + 1)}>
            Try again
          </Button>
          <Link
            to="/learn"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            Browse curriculum
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const displayName = firstName(data.user.fullName ?? profile.fullName);
  const nextLessonHref = data.continueLearning?.lessonSlug
    ? `/learn/${data.continueLearning.lessonSlug}`
    : "/learn";

  const stats = [
    {
      label: "Lessons completed",
      value: `${data.stats.lessonsCompleted} / ${data.stats.lessonsTotal}`,
      icon: CheckCircle2,
    },
    {
      label: "XP earned",
      value: formatNumber(data.stats.xpEarned),
      icon: Star,
    },
    {
      label: "Minutes learned",
      value: formatNumber(data.stats.minutesLearned),
      icon: Clock,
    },
    {
      label: "Current streak",
      value: `${data.stats.streakDays} ${data.stats.streakDays === 1 ? "day" : "days"}`,
      icon: Flame,
    },
  ];

  const quickActions = [
    {
      label: "Browse Curriculum",
      description: "All modules and lessons",
      href: "/curriculum",
      icon: BookOpen,
    },
    {
      label: "View Progress",
      description: "XP, badges, and certificates",
      href: "/profile",
      icon: BarChart3,
    },
    {
      label: "Continue Course",
      description: "Pick up your next lesson",
      href: nextLessonHref,
      icon: Trophy,
    },
    {
      label: "Settings",
      description: "Profile and account",
      href: "/profile#edit",
      icon: Settings,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-none px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {error ? (
        <div className="mb-5">
          <SetupNotice message={error} />
        </div>
      ) : null}

      <div className="space-y-5">
        <section className="relative animate-os-fade-up overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card to-muted/40 p-6 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-sky-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <Sparkles className="size-3 text-violet-500" />
                Your learning space
              </span>
              <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 bg-clip-text text-transparent dark:from-violet-400 dark:via-fuchsia-400 dark:to-sky-400">
                  {displayName}
                </span>
              </h1>
              <p className="mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
                Pick up where you left off and keep building your OS knowledge.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/learn"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "group h-11 rounded-full px-5 text-sm shadow-sm transition-all hover:shadow-md",
                  )}
                >
                  Browse curriculum
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  to="/profile"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 rounded-full px-5 text-sm",
                  )}
                >
                  View progress
                </Link>
              </div>
            </div>

            <DashboardHeroArt className="hidden h-56 w-full max-w-sm shrink-0 text-muted-foreground lg:block" />
          </div>
        </section>

        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              style={{ animationDelay: `${index * 55}ms` }}
              className="group animate-os-fade-up rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-full ring-1 transition-transform duration-300 group-hover:scale-110",
                    STAT_TONES[index],
                  )}
                >
                  <stat.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <dt className="truncate text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </dt>
                  <dd className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight">
                    {stat.value}
                  </dd>
                </div>
              </div>
            </div>
          ))}
        </dl>

        <div className="grid gap-5 lg:grid-cols-3">
          <section className="animate-os-fade-up rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6 lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-violet-500/10 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-400">
                <Play className="size-4" />
              </span>
              <h2 className="text-base font-semibold tracking-tight">
                Continue learning
              </h2>
            </div>

            {data.continueLearning ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 ring-1 ring-white/10 sm:w-32">
                  <div className="absolute inset-0 bg-grid opacity-20" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="size-1.5 rounded-full bg-rose-400/80" />
                    <span className="size-1.5 rounded-full bg-amber-400/80" />
                    <span className="size-1.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="relative text-4xl drop-shadow-lg">🐧</span>
                  <span className="absolute bottom-2 right-2 font-mono text-[9px] text-white/40">
                    ~ ./os
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold tracking-tight">
                        {data.continueLearning.moduleTitle}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {data.continueLearning.moduleDescription}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
                      {data.continueLearning.completedLessons} /{" "}
                      {data.continueLearning.totalLessons}
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-500 transition-all duration-700 ease-out"
                      style={{
                        width: `${data.continueLearning.progressPct}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4">
                    <Link
                      to={nextLessonHref}
                      className={cn(
                        buttonVariants({ size: "sm" }),
                        "group h-9 rounded-full px-4",
                      )}
                    >
                      Resume lesson
                      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 px-6 py-10 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Trophy className="size-5" />
                </span>
                <p className="mt-3 text-sm font-semibold">
                  You have completed every lesson
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Revisit any module to keep the knowledge fresh.
                </p>
                <Link
                  to="/learn#curriculum"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-4 rounded-full",
                  )}
                >
                  Review the curriculum
                </Link>
              </div>
            )}
          </section>

          <section className="animate-os-fade-up rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20 dark:text-amber-400">
                <Zap className="size-4" />
              </span>
              <h2 className="text-base font-semibold tracking-tight">
                Quick Actions
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  to={action.href}
                  className="group flex items-start gap-2.5 rounded-xl border border-border/60 bg-background/60 p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-muted/50 hover:shadow-sm"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors duration-200 group-hover:bg-background group-hover:text-foreground">
                    <action.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium leading-tight">
                      {action.label}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[10px] leading-tight text-muted-foreground">
                      {action.description}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <section className="animate-os-fade-up rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6 lg:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-400">
                  <Map className="size-4" />
                </span>
                <h2 className="text-base font-semibold tracking-tight">
                  Your Learning Path
                </h2>
              </div>
              <Link
                to="/learn#curriculum"
                className="group inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                View all
                <ArrowRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>

            {data.modules.length > 0 ? (
              <div className="mt-3 space-y-1">
                {data.modules.map((module, index) => {
                  const Icon = MODULE_ICONS[index % MODULE_ICONS.length];
                  return (
                    <Link
                      key={module.id}
                      to={moduleHref(module)}
                      className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-200 hover:bg-muted/60"
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg ring-1 transition-transform duration-200 group-hover:scale-105",
                          MODULE_TONES[index % MODULE_TONES.length],
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {module.title}
                        </span>
                        <span className="mt-1.5 flex items-center gap-2">
                          <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-500 transition-all duration-700 ease-out"
                              style={{ width: `${module.progressPct}%` }}
                            />
                          </span>
                          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                            {module.progressPct}%
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {module.completedLessons} / {module.totalLessons}
                      </span>
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
                The curriculum is still being prepared. Check back soon.
              </p>
            )}
          </section>

          <div className="space-y-5">
            <section className="relative animate-os-fade-up flex flex-col justify-center overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 text-white shadow-lg">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07]" />
              <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 size-40 rounded-full bg-sky-500/10 blur-3xl" />

              <div className="relative max-w-[68%]">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  <Flame className="size-3 text-orange-400" />
                  Keep the momentum
                </p>
                <h2 className="mt-3 text-xl font-semibold tracking-tight">
                  Keep going <span className="align-middle">🚀</span>
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  A great OS engineer never stops learning.
                </p>
                <Link
                  to={nextLessonHref}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "group mt-5 h-9 rounded-full border-white/25 bg-white/5 px-4 text-white hover:bg-white/15 hover:text-white",
                  )}
                >
                  Continue Learning
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>

              <span className="pointer-events-none absolute -bottom-6 right-1 select-none text-8xl opacity-95 drop-shadow-2xl sm:right-4 sm:text-9xl">
                🐧
              </span>
            </section>

            <section className="animate-os-fade-up rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                  <Clock className="size-4" />
                </span>
                <h2 className="text-base font-semibold tracking-tight">
                  Recent Activity
                </h2>
              </div>

              {data.recentActivity.length > 0 ? (
                <ul className="mt-4 space-y-2.5">
                  {data.recentActivity.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-background/60 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">{item.title}</p>
                        {item.moduleTitle ? (
                          <p className="truncate text-[11px] text-muted-foreground">
                            {item.moduleTitle}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelative(item.completedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-5 text-center text-xs text-muted-foreground">
                  Complete a lesson or challenge to see your recent activity.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
