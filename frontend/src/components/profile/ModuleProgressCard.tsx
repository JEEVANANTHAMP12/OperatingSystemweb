import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";

import type { ModuleWithLessons } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ModuleProgressItem = ModuleWithLessons & {
  done: number;
  percent: number;
};

export function ModuleProgressCard({
  modules,
  completedIds,
}: {
  modules: ModuleProgressItem[];
  completedIds: Set<string>;
}) {
  return (
    <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            <BookOpen className="size-4.5 text-[#1cb0f6]" aria-hidden="true" />
            Module progress
          </h2>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
            Click any module to jump straight back in.
          </p>
        </div>
        <Link
          to="/learn"
          className="text-[13px] font-extrabold text-[#0e7ac0] hover:underline dark:text-sky-400"
        >
          Open course →
        </Link>
      </div>

      {modules.length === 0 ? (
        <p className="mt-4 rounded-[16px] border-2 border-dashed border-border px-4 py-10 text-center text-[13px] font-semibold text-muted-foreground">
          No curriculum modules are available yet.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {modules.map((mod, idx) => {
            const targetLesson =
              mod.lessons.find((lesson) => !completedIds.has(lesson.id)) ??
              mod.lessons[0];
            const isComplete =
              mod.lessons.length > 0 && mod.done >= mod.lessons.length;

            return (
              <Link
                key={mod.id}
                to={targetLesson ? `/learn/${targetLesson.slug}` : "/learn"}
                className={cn(
                  "group flex flex-col gap-2.5 rounded-[16px] border-2 p-4 transition-all duration-150 hover:-translate-y-0.5",
                  isComplete
                    ? "border-[#cdeeb0] bg-[#f7fdf1] dark:border-emerald-500/30 dark:bg-emerald-500/5"
                    : "border-[#e5e7eb] bg-[#f6f7f9]/60 hover:border-[#cdeeb0] hover:bg-white dark:border-border dark:bg-secondary/30 dark:hover:bg-secondary/60",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Module {idx + 1}
                    </span>
                    <p className="truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                      {mod.title}
                    </p>
                  </div>
                  {isComplete ? (
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#58cc02]" />
                  ) : (
                    <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-[#58cc02]" />
                  )}
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700",
                      isComplete ? "bg-[#58cc02]" : "bg-[#1cb0f6]",
                    )}
                    style={{ width: `${mod.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[12px] font-bold text-muted-foreground tabular-nums">
                  <span>
                    {mod.done} / {mod.lessons.length} lessons
                  </span>
                  <span
                    className={cn(
                      isComplete && "text-[#2b6b00] dark:text-emerald-300",
                    )}
                  >
                    {mod.percent}%
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
