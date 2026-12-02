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
  Award,
} from "lucide-react";

import { CurriculumMap } from "@/src/components/curriculum/CurriculumMap";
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
import type {
  LessonSummary,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function parseMinutes(duration: string): number {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) ? value : 0;
}

function calculateStreak(progress: ProgressRecord[]): number {
  const days = new Set(
    progress
      .filter((row) => row.completed && row.completed_at)
      .map((row) =>
        new Date(row.completed_at as string).toISOString().slice(0, 10),
      ),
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

  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedLessons = lessons.filter((lesson) => completedIds.has(lesson.id));
  const minutesLearned = completedLessons.reduce(
    (total, lesson) => total + parseMinutes(lesson.duration),
    0,
  );
  const streak = calculateStreak(progress);
  const totalXp = completedLessons.reduce((sum, lesson) => sum + 10, 0);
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
      label: "XP earned",
      value: String(totalXp),
      hint: "from completed lessons",
      icon: Award,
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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="animate-os-fade-up flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <Badge variant="outline" className="gap-1.5 text-[11px]">
            <Sparkles className="size-3" />
            Your learning space
          </Badge>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back, {profile.fullName?.split(" ")[0] ?? "Learner"}.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Pick up where you left off and keep building your OS knowledge.
          </p>
        </div>
        <Link
          to="/learn"
          className={cn(buttonVariants({ size: "lg" }), "h-10 w-fit px-4 text-sm")}
        >
          Browse curriculum
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {error ? (
        <div className="mb-8">
          <SetupNotice message={error} />
        </div>
      ) : null}

      {loading ? (
        <div className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading dashboard...
        </div>
      ) : (
        <>
          <dl className="mb-8 grid gap-4 sm:grid-cols-4">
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

          <CurriculumMap />
        </>
      )}
    </div>
  );
}
