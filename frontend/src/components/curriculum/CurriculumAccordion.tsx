import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Binary,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FolderTree,
  GitBranch,
  Layers,
  List,
  Network,
  Play,
  ShieldCheck,
} from "lucide-react";

import type { ModuleWithLessons } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS = [Cpu, GitBranch, Binary, FolderTree, Layers, Network, ShieldCheck];

export function CurriculumAccordion({
  modules,
  completedIds,
  totalLessons,
  overallPercent,
}: {
  modules: ModuleWithLessons[];
  completedIds: Set<string>;
  totalLessons: number;
  overallPercent: number;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(
    modules[0]?.id ?? null,
  );

  const activeIndex = modules.findIndex((m) => m.id === expandedId);

  return (
    <div className="mx-auto w-full max-w-none rounded-3xl border border-border/70 bg-background p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl border border-border/70 bg-muted/60 text-muted-foreground">
          <List className="size-4" />
        </span>
        <h2 className="text-lg font-semibold tracking-tight">Curriculum</h2>
      </div>

      <div className="mt-5 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {expandedId && activeIndex >= 0
            ? `Module ${activeIndex + 1} of ${modules.length}`
            : `${modules.length} modules`}
        </span>
        <span className="font-semibold">{overallPercent}% Complete</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
          style={{ width: `${overallPercent}%` }}
        />
      </div>

      <div className="mt-5 space-y-2.5">
        {modules.map((mod, idx) => {
          const isOpen = expandedId === mod.id;
          const Icon = ICONS[idx % ICONS.length];
          const done = mod.lessons.filter((l) => completedIds.has(l.id)).length;

          return (
            <div key={mod.id} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : mod.id)}
                aria-expanded={isOpen}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-200",
                  isOpen
                    ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-muted/50 text-foreground hover:bg-muted",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isOpen ? "text-sky-400 dark:text-sky-600" : "text-muted-foreground",
                    )}
                  />
                  <span className="truncate">{mod.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "font-mono text-xs",
                      isOpen ? "text-zinc-300 dark:text-zinc-600" : "text-muted-foreground",
                    )}
                  >
                    {done}/{mod.lessons.length}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform duration-300",
                      isOpen ? "rotate-180" : "",
                    )}
                  />
                </span>
              </button>

              <div
                inert={!isOpen || undefined}
                aria-hidden={!isOpen}
                className={cn(
                  "grid transition-all duration-300 ease-out",
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="overflow-hidden">
                  <div className="space-y-1.5 pt-2 pl-2">
                    {mod.lessons.map((lesson) => {
                      const completed = completedIds.has(lesson.id);
                      return (
                        <Link
                          key={lesson.id}
                          to={`/learn/${lesson.slug}`}
                          className="group flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5 text-sm transition-colors hover:bg-muted"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "grid size-6 shrink-0 place-items-center rounded-full",
                                completed
                                  ? "bg-emerald-500/15 text-emerald-500"
                                  : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
                              )}
                            >
                              {completed ? (
                                <CheckCircle2 className="size-3.5" />
                              ) : (
                                <Play className="size-2.5 fill-current" />
                              )}
                            </span>
                            <span className="truncate font-medium">{lesson.title}</span>
                          </span>
                          <Play className="size-3 shrink-0 fill-current text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-5 border-t border-border/60 pt-4 text-xs text-muted-foreground">
        {modules.length} modules · {totalLessons} lessons. Work through them in order or
        jump to any topic.
      </p>
    </div>
  );
}
