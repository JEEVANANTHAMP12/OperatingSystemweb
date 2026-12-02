"use client";

import { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  getCurriculum,
  getUserProgress,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type {
  LessonSummary,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function CurriculumMap() {
  const { accessToken } = useAuth();
  const { hash } = useLocation();
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getCurriculum(), getUserProgress(accessToken)]).then(
      ([curriculum, nextProgress]) => {
        if (!active) return;
        setModules(curriculum.modules);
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

  // Calculate which lessons are unlocked (all previous lessons completed)
  const unlockedLessonIds = useMemo(() => {
    const unlocked = new Set<string>();
    let allPreviousCompleted = true;

    for (const module of modules) {
      for (const lesson of module.lessons) {
        if (allPreviousCompleted) {
          unlocked.add(lesson.id);
        }
        if (!completedIds.has(lesson.id)) {
          allPreviousCompleted = false;
        }
      }
    }

    return unlocked;
  }, [modules, completedIds]);

  const totalLessons = modules.reduce(
    (sum, m) => sum + m.lessons.length,
    0,
  );
  const completedCount = modules.reduce(
    (sum, m) => sum + m.lessons.filter((l) => completedIds.has(l.id)).length,
    0,
  );

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Badge variant="outline" className="gap-1.5 text-[11px]">
              <Sparkles className="size-3" />
              Curriculum Map
            </Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Your Learning Path
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="text-xs">
              {completedCount} / {totalLessons} lessons
            </Badge>
            <Badge variant="outline" className="text-xs">
              {Math.round((completedCount / totalLessons) * 100)}%
            </Badge>
          </div>
        </div>
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${(completedCount / totalLessons) * 100}%` }}
          />
        </div>
      </div>

      {modules.map((module, moduleIndex) => {
        const moduleCompleted = module.lessons.every((l) =>
          completedIds.has(l.id),
        );

        return (
          <Card key={module.id} className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-mono text-xs font-bold">
                    {moduleIndex + 1}
                  </div>
                  <div>
                    <CardTitle className="text-lg">{module.title}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {module.lessons.length} lesson
                      {module.lessons.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                {moduleCompleted && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    ✓ Complete
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {module.description}
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {module.lessons.map((lesson, lessonIndex) => {
                  const isCompleted = completedIds.has(lesson.id);
                  const isUnlocked = unlockedLessonIds.has(lesson.id);
                  const isFirstInModule = lessonIndex === 0;

                  return (
                    <Link
                      key={lesson.id}
                      to={`/learn/${lesson.slug}`}
                      className={cn(
                        "group relative flex flex-col rounded-xl border p-4 transition-all duration-200",
                        isCompleted
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : isUnlocked
                            ? "border-border/70 bg-background hover:border-border hover:shadow-md hover:-translate-y-1"
                            : "border-gray-600/30 bg-gray-900/20 opacity-60 cursor-not-allowed",
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-bold border">
                            {isCompleted ? (
                              <CheckCircle2 className="size-3.5 text-emerald-500" />
                            ) : (
                              lessonIndex + 1
                            )}
                          </span>
                          {isCompleted ? (
                            <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                              Done
                            </span>
                          ) : !isUnlocked ? (
                            <Lock className="size-3 text-muted-foreground" />
                          ) : null}
                        </div>
                      </div>
                      <h3 className="text-sm font-semibold line-clamp-1 mb-1 text-foreground group-hover:text-foreground">
                        {lesson.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">
                        {lesson.description}
                      </p>
                      <div className="flex items-center justify-between gap-3 mt-auto">
                        <Badge variant="secondary" className="text-[10px]">
                          {lesson.duration}
                        </Badge>
                        {!isUnlocked && (
                          <Badge variant="outline" className="text-[10px]">
                            Locked
                          </Badge>
                                                    )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
