import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Sparkles,
  Terminal,
  Code,
} from "lucide-react";

import { CurriculumMap } from "@/src/components/curriculum/CurriculumMap";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { getCurriculum, getUserProgress } from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { LessonSummary, ModuleWithLessons, ProgressRecord } from "@/lib/types";

const CHALLENGE_ICONS: Record<string, typeof Terminal> = {
  terminal: Terminal,
  code: Code,
  quiz: BookOpen,
  simulation: Layers,
};

export function LearnPage() {
  const { accessToken } = useAuth();
  const { hash } = useLocation();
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

  useEffect(() => {
    if (!loading && hash === "#curriculum") {
      document.getElementById("curriculum")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [loading, hash]);

  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedCount = lessons.filter((lesson) =>
    completedIds.has(lesson.id),
  ).length;
  const percent = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_70%)]" />
        <div className="animate-os-fade-up relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Badge variant="outline" className="gap-1.5 text-[11px]">
            <BookOpen className="size-3" />
            The full curriculum
          </Badge>
          <h1 className="mt-5 max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Learn operating systems, one mechanism at a time.
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            {lessons.length} free lessons across {modules.length} modules. Every
            article starts with the problem, then shows the abstraction and the
            kernel machinery behind it.
          </p>

          {lessons.length > 0 ? (
            <div className="mt-8 max-w-md">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="size-3.5 text-emerald-500" />
                  {completedCount} of {lessons.length} lessons complete
                </span>
                <span className="text-muted-foreground">{percent}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <div
        id="curriculum"
        className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        {error ? <SetupNotice message={error} /> : null}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading curriculum...
          </div>
        ) : null}

        {!loading && !error && modules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 p-10 text-center">
            <BookOpen className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No lessons yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Run <code className="rounded bg-muted px-1 py-0.5">npm run db:seed</code>{" "}
              to load the curriculum.
            </p>
          </div>
        ) : null}

        <div className="space-y-14">
          {modules.map((module, index) => {
            const done = module.lessons.filter((lesson) =>
              completedIds.has(lesson.id),
            ).length;

            return (
              <section key={module.id} aria-labelledby={`module-${index}`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl border border-border/70 bg-muted/60 font-mono text-xs font-semibold text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                        Module {index + 1}
                      </p>
                      <h2
                        id={`module-${index}`}
                        className="text-lg font-semibold tracking-tight"
                      >
                        {module.title}
                      </h2>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {module.lessons.length} lesson
                    {module.lessons.length === 1 ? "" : "s"} · {done} complete
                  </p>
                </div>

                <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                  {module.description}
                </p>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {module.lessons.map((lesson) => {
                    const completed = completedIds.has(lesson.id);

                    return (
                      <Link
                        key={lesson.id}
                        to={`/learn/${lesson.slug}`}
                        className="group flex flex-col rounded-2xl border border-border/70 bg-background p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="flex items-center gap-2 text-sm font-semibold leading-snug">
                              {completed ? (
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                              ) : null}
                              {lesson.title}
                            </h3>
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                              {lesson.description}
                            </p>
                          </div>
                          <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
                          <Badge variant="secondary" className="gap-1 text-[10px]">
                            <Clock className="size-3" />
                            {lesson.duration}
                          </Badge>
                          <Badge variant="outline" className="gap-1 text-[10px]">
                            <Layers className="size-3" />
                            {lesson.level}
                          </Badge>
                          {completed ? (
                            <Badge
                              variant="outline"
                              className="gap-1 border-emerald-500/30 text-[10px] text-emerald-600 dark:text-emerald-400"
                            >
                              Completed
                            </Badge>
                          ) : null}
                        </div>

                        <div className="mt-4 pt-4 border-t border-border/50">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-medium text-muted-foreground">
                              Interactive challenge
                            </span>
                            <Link
                              to={`/challenge/lesson-${lesson.slug}`}
                              className="text-xs text-sky-600 dark:text-sky-400 hover:underline"
                            >
                              Start challenge →
                            </Link>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
