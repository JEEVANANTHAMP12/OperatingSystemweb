import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  Loader2,
  Sparkles,
} from "lucide-react";

import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurriculum, getUserProgress } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { LessonSummary, ModuleWithLessons, ProgressRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

function parseMinutes(duration: string): number {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) ? value : 0;
}

function calculateStreak(progress: ProgressRecord[]): number {
  const days = new Set(
    progress
      .filter((row) => row.completed && row.completed_at)
      .map((row) => new Date(row.completed_at as string).toISOString().slice(0, 10)),
  );

  if (days.size === 0) return 0;

  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);

  if (!days.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}

export function DashboardPage() {
  const { profile, accessToken } = useAuth();
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getCurriculum(), getUserProgress(accessToken)]).then(
      ([curriculum, nextProgress]) => {
        if (!active) return;
        setModules(curriculum.modules);
        setLessons(curriculum.lessons);
        setError(curriculum.error);
        setProgress(nextProgress);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [accessToken]);

  const firstName = profile.fullName.split(" ")[0];
  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedLessons = lessons.filter((lesson) => completedIds.has(lesson.id));
  const minutesLearned = completedLessons.reduce(
    (total, lesson) => total + parseMinutes(lesson.duration),
    0,
  );
  const streak = calculateStreak(progress);
  const nextLesson =
    lessons.find((lesson) => !completedIds.has(lesson.id)) ?? lessons[0] ?? null;
  const startIndex = nextLesson
    ? Math.max(0, lessons.findIndex((lesson) => lesson.id === nextLesson.id))
    : 0;
  const continueLessons = lessons.slice(startIndex, startIndex + 3);

  const stats = [
    {
      label: "Lessons completed",
      value: String(completedLessons.length),
      hint: `of ${lessons.length} total`,
      icon: GraduationCap,
    },
    {
      label: "Minutes learned",
      value: String(minutesLearned),
      hint: "across completed lessons",
      icon: Clock,
    },
    {
      label: "Current streak",
      value: String(streak),
      hint: streak === 1 ? "day in a row" : "days in a row",
      icon: Flame,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="animate-os-fade-up flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="outline" className="gap-1.5 text-[11px]">
            <Sparkles className="size-3" />
            Your learning space
          </Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            The kernel is waiting. Pick up a lesson, or start from the top and build the
            whole picture.
          </p>
        </div>
        <Link
          to="/learn"
          className={cn(buttonVariants({ size: "lg" }), "h-10 w-fit px-4 text-sm")}
        >
          Browse lessons
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {error ? (
        <div className="mt-8">
          <SetupNotice message={error} />
        </div>
      ) : null}

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading dashboard...
        </div>
      ) : (
        <>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => (
              <Card
                key={stat.label}
                size="sm"
                className="animate-os-fade-up transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
              >
                <CardHeader className="flex-row items-center justify-between">
                  <CardDescription>{stat.label}</CardDescription>
                  <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <stat.icon className="size-4" />
                  </span>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{stat.hint}</p>
                </CardContent>
              </Card>
            ))}
          </dl>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Continue learning</CardTitle>
                <CardDescription>
                  {nextLesson
                    ? `Up next: ${nextLesson.title}.`
                    : "You have completed every lesson. Revisit any time."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {continueLessons.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Add lessons with{" "}
                    <code className="rounded bg-muted px-1">npm run db:seed</code>.
                  </p>
                ) : (
                  continueLessons.map((lesson, index) => {
                    const completed = completedIds.has(lesson.id);

                    return (
                      <Link
                        key={lesson.id}
                        to={`/learn/${lesson.slug}`}
                        className="group flex items-center gap-4 rounded-xl border border-border/60 p-3 transition-colors hover:bg-muted/50"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted font-mono text-xs font-semibold text-muted-foreground">
                          {completed ? (
                            <CheckCircle2 className="size-4 text-emerald-500" />
                          ) : (
                            String(startIndex + index + 1).padStart(2, "0")
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{lesson.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {lesson.duration} · {completed ? "Completed" : lesson.level}
                          </p>
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your curriculum</CardTitle>
                <CardDescription>
                  {modules.length > 0
                    ? `${modules.length} modules, one coherent picture.`
                    : "Curriculum modules will appear here."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {modules.map((module, index) => {
                  const done = module.lessons.filter((lesson) =>
                    completedIds.has(lesson.id),
                  ).length;
                  const percent = module.lessons.length
                    ? Math.round((done / module.lessons.length) * 100)
                    : 0;

                  return (
                    <div key={module.id}>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate font-medium">{module.title}</span>
                        </span>
                        <span className="shrink-0 text-muted-foreground">{percent}%</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-background">
                <BookOpen className="size-4 text-sky-500" />
              </span>
              <div>
                <p className="text-sm font-medium">Progress is saved automatically</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Mark lessons complete as you go. Your account keeps your progress across
                  devices.
                </p>
              </div>
            </div>
            <Link
              to={nextLesson ? `/learn/${nextLesson.slug}` : "/learn"}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-9 px-3 text-xs",
              )}
            >
              {nextLesson ? "Continue lesson" : "Browse lessons"}
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
