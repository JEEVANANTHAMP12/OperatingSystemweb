import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";

import { formatRelative } from "@/lib/format";
import type { CompletedLessonEntry } from "@/src/components/profile/profile-metrics";

const DEFAULT_VISIBLE = 8;

export function CompletedLessonsCard({
  entries,
  totalLessons,
}: {
  entries: CompletedLessonEntry[];
  totalLessons: number;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? entries : entries.slice(0, DEFAULT_VISIBLE);
  const hasMore = entries.length > DEFAULT_VISIBLE;

  return (
    <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
            <CheckCircle2 className="size-4.5 text-[#58cc02]" aria-hidden="true" />
            Completed lessons
          </h2>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
            Your most recent finished lessons, ready to review anytime.
          </p>
        </div>
        <span className="rounded-full bg-[#eefbe3] px-3 py-1 text-[12px] font-extrabold text-[#2b6b00] tabular-nums dark:bg-emerald-500/15 dark:text-emerald-300">
          {entries.length} / {totalLessons}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="mt-5 rounded-[16px] border-2 border-dashed border-border py-10 text-center text-muted-foreground">
          <Clock className="mx-auto size-9 opacity-45" />
          <p className="mt-2 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
            No lessons completed yet
          </p>
          <p className="mt-0.5 text-[12px] font-semibold">
            Finish your first lesson to build your study timeline.
          </p>
          <Link
            to="/learn"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[13px] font-extrabold text-[#173a00] transition-all hover:bg-[#61d800]"
          >
            Start learning
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-2.5">
            {visible.map((lesson) => (
              <Link
                key={lesson.id}
                to={`/learn/${lesson.slug}`}
                className="group flex items-center justify-between gap-3 rounded-[14px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/55 p-3.5 transition-colors hover:border-[#cdeeb0] hover:bg-white dark:border-border dark:bg-secondary/30 dark:hover:bg-secondary/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eefbe3] text-[#3c8c02] dark:bg-emerald-500/20 dark:text-emerald-300">
                    <CheckCircle2 className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                      {lesson.title}
                    </p>
                    <p className="truncate text-[12px] font-semibold text-muted-foreground">
                      {lesson.moduleTitle}
                      {lesson.completedAt
                        ? ` · ${formatRelative(lesson.completedAt)}`
                        : ""}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-muted-foreground dark:bg-card">
                  {lesson.duration}
                </span>
              </Link>
            ))}
          </div>

          {hasMore ? (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-secondary dark:text-foreground"
              >
                {showAll
                  ? "Show fewer"
                  : `Show all ${entries.length} lessons`}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
