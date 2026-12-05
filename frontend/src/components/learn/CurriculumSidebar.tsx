import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Cog,
  Cpu,
  FolderOpen,
  Layers,
  Network,
  Play,
  Rows3,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import type { ModuleWithLessons } from "@/lib/types";
import { cn } from "@/lib/utils";

const MODULE_ICONS: { match: RegExp; icon: LucideIcon }[] = [
  { match: /foundation|intro/i, icon: Sparkles },
  { match: /process|schedul/i, icon: Cog },
  { match: /memory|virtual/i, icon: Cpu },
  { match: /storage|file/i, icon: FolderOpen },
  { match: /concurrency|synchron/i, icon: Layers },
  { match: /network|security|isolation/i, icon: Network },
];

function moduleIcon(title: string): LucideIcon {
  return MODULE_ICONS.find((entry) => entry.match.test(title))?.icon ?? ShieldCheck;
}

type CurriculumSidebarProps = {
  modules: ModuleWithLessons[];
  completedIds: Set<string>;
  activeLessonId: string | null;
  activeModuleId: string | null;
  percent: number;
};

export function CurriculumSidebar({
  modules,
  completedIds,
  activeLessonId,
  activeModuleId,
  percent,
}: CurriculumSidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(activeModuleId ? [activeModuleId] : []),
  );

  useEffect(() => {
    if (!activeModuleId) return;
    setExpanded((current) => {
      if (current.has(activeModuleId)) return current;
      const next = new Set(current);
      next.add(activeModuleId);
      return next;
    });
  }, [activeModuleId]);

  const activeModuleIndex = Math.max(
    0,
    modules.findIndex((module) => module.id === activeModuleId),
  );

  function toggleModule(moduleId: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  }

  return (
    <aside
      id="curriculum"
      className="scroll-mt-24 self-start lg:sticky lg:top-20"
    >
      <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-[0_18px_50px_-34px_rgba(15,23,42,0.35)] sm:p-5 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Rows3 className="size-4" />
          </span>
          <h2 className="text-xl font-semibold tracking-tight">Curriculum</h2>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">
              Module {Math.min(activeModuleIndex + 1, modules.length)} of{" "}
              {modules.length}
            </span>
            <span className="font-semibold text-foreground">
              {percent}% Complete
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-500 ease-out dark:bg-slate-100"
              style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
            />
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          {modules.map((module) => {
            const Icon = moduleIcon(module.title);
            const done = module.lessons.filter((lesson) =>
              completedIds.has(lesson.id),
            ).length;
            const isOpen = expanded.has(module.id);
            const isActiveModule = module.id === activeModuleId;

            return (
              <div key={module.id}>
                <button
                  type="button"
                  onClick={() => toggleModule(module.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200",
                    isActiveModule
                      ? "bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900"
                      : "bg-muted/60 text-foreground hover:bg-muted",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isActiveModule
                        ? "text-white/80 dark:text-slate-700"
                        : "text-muted-foreground",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {module.title}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      isActiveModule
                        ? "text-white/70 dark:text-slate-500"
                        : "text-muted-foreground",
                    )}
                  >
                    {done}/{module.lessons.length}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="size-4 shrink-0 opacity-70" />
                  ) : (
                    <ChevronDown className="size-4 shrink-0 opacity-70" />
                  )}
                </button>

                {isOpen ? (
                  <ul className="mt-1 space-y-0.5 pb-1 pl-1">
                    {module.lessons.map((lesson) => {
                      const isCompleted = completedIds.has(lesson.id);
                      const isActive = lesson.id === activeLessonId;

                      return (
                        <li key={lesson.id}>
                          <Link
                            to={`/learn/${lesson.slug}`}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                              isActive
                                ? "bg-muted/80 font-medium text-foreground"
                                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                                isCompleted
                                  ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                                  : isActive
                                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                                    : "border-border bg-background text-transparent",
                              )}
                            >
                              {isCompleted ? (
                                <Check className="size-3" strokeWidth={3} />
                              ) : isActive ? (
                                <Play className="size-2.5 fill-current" />
                              ) : (
                                <Circle className="size-2" />
                              )}
                            </span>

                            <span className="min-w-0 flex-1 truncate">
                              {lesson.title}
                            </span>

                            <span className="shrink-0 text-muted-foreground/70">
                              {isCompleted ? (
                                <Check className="size-3.5" strokeWidth={2.5} />
                              ) : (
                                <Play
                                  className={cn(
                                    "size-3.5",
                                    isActive
                                      ? "fill-current text-foreground"
                                      : "text-muted-foreground/40 transition-colors group-hover:text-muted-foreground",
                                  )}
                                />
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>

        <p className="mt-4 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
          {modules.length} modules ·{" "}
          {modules.reduce((sum, module) => sum + module.lessons.length, 0)}{" "}
          lessons. Work through them in order or jump to any topic.
        </p>
      </div>
    </aside>
  );
}
