import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronUp,
  Code2,
  Cpu,
  FlaskConical,
  HelpCircle,
  Loader2,
  Terminal,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  getChallenges,
  getCurriculum,
  getUserChallengeProgress,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import type { ChallengeRecord, LessonSummary, ModuleRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChallengeCard } from "@/src/components/learn/HandsOnPractice";
import {
  CpuSchedulerSim,
  DiskSchedulerSim,
  PageReplacementSim,
} from "@/src/components/learn/OsSimulators";

type PracticeTab = "challenges" | "simulators";
type FilterType = "all" | "quiz" | "terminal" | "code";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function PracticePage() {
  const { accessToken } = useAuth();
  const [activeTab, setActiveTab] = useState<PracticeTab>("challenges");
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [showUnsolvedOnly, setShowUnsolvedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getChallenges().catch(() => []),
      getCurriculum().catch(() => null),
      accessToken
        ? getUserChallengeProgress(accessToken).catch(() => [])
        : Promise.resolve([]),
    ]).then(([ch, curr, progress]) => {
      if (!active) return;
      setChallenges(ch);
      setModules(curr?.modules ?? []);
      setLessons(curr?.lessons ?? []);
      setSolvedIds(
        new Set(progress.filter((p) => p.completed).map((p) => p.challenge_id)),
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const moduleByKey = useMemo(() => {
    const map = new Map<string, ModuleRecord>();
    for (const m of modules) {
      map.set(m.id, m);
      map.set(m.slug, m);
    }
    return map;
  }, [modules]);

  const lessonSlugById = useMemo(
    () => new Map(lessons.map((l) => [l.id, l.slug])),
    [lessons],
  );

  const groupedModules = useMemo(() => {
    const matches = challenges.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (showUnsolvedOnly && solvedIds.has(c.id)) return false;
      if (moduleFilter !== "all") {
        const mod =
          (c.module_slug ? moduleByKey.get(c.module_slug) : null) ??
          (c.module_id ? moduleByKey.get(c.module_id) : null) ??
          null;
        if (!mod || mod.slug !== moduleFilter) return false;
      }
      return true;
    });

    const groups = new Map<
      string,
      {
        key: string;
        order: number;
        title: string;
        slug: string;
        items: ChallengeRecord[];
      }
    >();

    for (const ch of matches) {
      const mod =
        (ch.module_slug ? moduleByKey.get(ch.module_slug) : null) ??
        (ch.module_id ? moduleByKey.get(ch.module_id) : null) ??
        null;
      const key = mod?.slug ?? ch.module_slug ?? ch.module_id ?? "other";
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(ch);
      } else {
        groups.set(key, {
          key,
          order: mod?.order ?? 999,
          title: mod?.title ?? "General Practice",
          slug: mod?.slug ?? key,
          items: [ch],
        });
      }
    }

    return [...groups.values()].sort((a, b) => a.order - b.order);
  }, [challenges, typeFilter, showUnsolvedOnly, moduleFilter, solvedIds, moduleByKey]);

  const availableModules = useMemo(() => {
    const present = new Set<string>();
    for (const c of challenges) {
      const mod =
        (c.module_slug ? moduleByKey.get(c.module_slug) : null) ??
        (c.module_id ? moduleByKey.get(c.module_id) : null) ??
        null;
      if (mod) present.add(mod.slug);
    }
    return [...modules]
      .filter((m) => present.has(m.slug))
      .sort((a, b) => a.order - b.order);
  }, [challenges, modules, moduleByKey]);

  const totalXp = challenges.reduce((s, c) => s + c.xp_points, 0);
  const earnedXp = challenges
    .filter((c) => solvedIds.has(c.id))
    .reduce((s, c) => s + c.xp_points, 0);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#e5e7eb] bg-white p-6 dark:border-border dark:bg-card sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#3c8c02] dark:text-[#74eb1f]">
            Hands-On Lab Hub
          </p>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-[#1f2430] dark:text-foreground">
            Practice Arena
          </h1>
          <p className="mt-1 text-[14px] font-semibold text-muted-foreground">
            Solve quizzes, terminal labs, and C challenges right here — plus run
            live OS simulators.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="rounded-[16px] border border-[#cdeeb0] bg-[#eefbe3] px-4 py-3 text-center dark:border-emerald-500/35 dark:bg-emerald-500/15">
            <p className="flex items-center justify-center gap-1 font-mono text-[11px] font-bold uppercase text-[#2b6b00] dark:text-emerald-300">
              <Trophy className="size-3.5" />
              Solved
            </p>
            <p className="mt-0.5 text-[20px] font-extrabold tabular-nums text-[#1f2430] dark:text-white">
              {solvedIds.size} / {challenges.length}
            </p>
          </div>
          <div className="rounded-[16px] border border-violet-200 bg-[#f1eaff] px-4 py-3 text-center dark:border-violet-500/35 dark:bg-violet-500/15">
            <p className="font-mono text-[11px] font-bold uppercase text-[#5b2bb5] dark:text-violet-300">
              Lab XP
            </p>
            <p className="mt-0.5 text-[20px] font-extrabold tabular-nums text-[#5b2bb5] dark:text-violet-200">
              {earnedXp} / {totalXp}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white p-1.5 ring-1 ring-[#e5e7eb] dark:bg-card dark:ring-border">
          <button
            type="button"
            onClick={() => setActiveTab("challenges")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-extrabold transition-colors",
              activeTab === "challenges"
                ? "bg-[#58cc02] text-[#123000]"
                : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
            )}
          >
            <FlaskConical className="size-4" />
            Challenges ({challenges.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("simulators")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-extrabold transition-colors",
              activeTab === "simulators"
                ? "bg-[#58cc02] text-[#123000]"
                : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
            )}
          >
            <Cpu className="size-4" />
            Simulators (3)
          </button>
        </div>

        <Link
          to="/learn"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-foreground"
        >
          <BookOpen className="size-4 text-[#58cc02]" />
          Back to lessons
        </Link>
      </div>

      {/* Tab Content */}
      {activeTab === "simulators" ? (
        <div className="mt-6 space-y-6">
          <CpuSchedulerSim />
          <PageReplacementSim />
          <DiskSchedulerSim />
        </div>
      ) : (
        <>
          {/* Challenge Filters */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white p-1 ring-1 ring-[#e5e7eb] dark:bg-card dark:ring-border">
              {(["all", "quiz", "terminal", "code"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    "cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] font-extrabold capitalize transition-colors",
                    typeFilter === t
                      ? "bg-[#eefbe3] text-[#2b6b00] dark:bg-[#58cc02]/20 dark:text-[#74eb1f]"
                      : "text-[#4b5263] hover:text-[#1f2430] dark:text-muted-foreground dark:hover:text-foreground",
                  )}
                >
                  {t === "all" ? "All Labs" : t}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-[#4b5263] dark:text-muted-foreground">
              <input
                type="checkbox"
                checked={showUnsolvedOnly}
                onChange={(e) => setShowUnsolvedOnly(e.target.checked)}
                className="size-4 accent-[#58cc02]"
              />
              Unsolved only
            </label>
          </div>

          {/* Module Quick-Filter Chips */}
          {availableModules.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setModuleFilter("all")}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-[12px] font-extrabold transition-colors",
                  moduleFilter === "all"
                    ? "border-[#58cc02] bg-[#58cc02] text-[#123000]"
                    : "border-[#e5e7eb] bg-white text-[#4b5263] hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-muted-foreground",
                )}
              >
                All Modules
              </button>
              {availableModules.map((mod) => (
                <button
                  key={mod.slug}
                  type="button"
                  title={mod.title}
                  onClick={() => setModuleFilter(mod.slug)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 font-mono text-[11.5px] font-bold transition-colors",
                    moduleFilter === mod.slug
                      ? "border-[#58cc02] bg-[#58cc02] text-[#123000]"
                      : "border-[#e5e7eb] bg-white text-[#4b5263] hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-muted-foreground",
                  )}
                >
                  M{mod.order}
                </button>
              ))}
            </div>
          ) : null}

          {/* Challenges Grouped Module-Wise (Inline Solvable!) */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm font-semibold text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-[#58cc02]" />
              Loading practice labs…
            </div>
          ) : groupedModules.length === 0 ? (
            <div className="mt-6 rounded-[18px] border-2 border-dashed border-border bg-white p-12 text-center dark:bg-card">
              <p className="text-[15px] font-extrabold">No matching labs found</p>
              <p className="mt-1 text-[13px] font-semibold text-muted-foreground">
                Try switching filters to view more challenges.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {groupedModules.map((group) => {
                const groupSolved = group.items.filter((c) =>
                  solvedIds.has(c.id),
                ).length;
                const groupPct =
                  group.items.length > 0
                    ? Math.round((groupSolved / group.items.length) * 100)
                    : 0;
                const groupAllDone =
                  group.items.length > 0 && groupSolved === group.items.length;

                return (
                  <section key={group.key} className="space-y-3">
                    {/* Module Section Header */}
                    <div className="flex flex-col gap-2 rounded-[16px] border border-[#e5e7eb] bg-white px-4 py-3.5 dark:border-border dark:bg-card sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-extrabold",
                            groupAllDone
                              ? "bg-[#58cc02] text-[#123000]"
                              : "bg-[#eefbe3] text-[#2b6b00] dark:bg-[#58cc02]/15 dark:text-[#74eb1f]",
                          )}
                        >
                          {groupAllDone ? (
                            <CheckCircle2 className="size-4" />
                          ) : (
                            group.order === 999 ? "•" : group.order
                          )}
                        </span>
                        <h2 className="truncate text-[16px] font-extrabold text-[#1f2430] dark:text-foreground">
                          {group.title}
                        </h2>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
                          <div
                            className="h-2 rounded-full bg-[#58cc02] transition-all duration-300"
                            style={{ width: `${groupPct}%` }}
                          />
                        </div>
                        <span className="whitespace-nowrap font-mono text-[12px] font-bold text-[#2b6b00] tabular-nums dark:text-[#74eb1f]">
                          {groupSolved}/{group.items.length} solved
                        </span>
                      </div>
                    </div>

                    {/* Module's Challenge Cards */}
                    <div className="space-y-3">
                      {group.items.map((ch) => {
                        const solved = solvedIds.has(ch.id);
                        const isOpen = expandedId === ch.id;
                        const rawLessonTarget =
                          ch.lesson_slug ??
                          (ch.lesson_id ? lessonSlugById.get(ch.lesson_id) : null) ??
                          null;
                        const lessonSlug =
                          rawLessonTarget && !UUID_RE.test(rawLessonTarget)
                            ? rawLessonTarget
                            : null;
                        const Icon =
                          ch.type === "terminal"
                            ? Terminal
                            : ch.type === "code"
                              ? Code2
                              : HelpCircle;

                        return (
                          <div
                            key={ch.id}
                            className={cn(
                              "rounded-[20px] border-2 bg-white transition-all dark:bg-card",
                              isOpen
                                ? "border-[#58cc02] shadow-md"
                                : solved
                                  ? "border-[#cdeeb0] bg-[#eefbe3]/35 dark:border-emerald-500/35 dark:bg-emerald-500/5"
                                  : "border-[#e5e7eb] hover:border-[#58cc02]/60 dark:border-border",
                            )}
                          >
                            {/* Card Header Row */}
                            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#4b5263] dark:bg-muted dark:text-muted-foreground">
                                    <Icon className="size-3.5 text-[#58cc02]" />
                                    {ch.type}
                                  </span>
                                  <span className="rounded-full bg-[#f1eaff] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5b2bb5] tabular-nums dark:bg-violet-500/20 dark:text-violet-300">
                                    +{ch.xp_points} XP
                                  </span>
                                  {solved ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#58cc02] px-2.5 py-0.5 text-[11px] font-extrabold text-[#123000]">
                                      <CheckCircle2 className="size-3" />
                                      Solved
                                    </span>
                                  ) : null}
                                </div>

                                <h3 className="mt-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
                                  {ch.title}
                                </h3>
                                <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
                                  {ch.description}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {lessonSlug ? (
                                  <Link
                                    to={`/learn/${lessonSlug}`}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-[#e5e7eb] bg-[#f6f7f9] px-3 text-[12.5px] font-extrabold text-[#4b5263] transition-colors hover:border-[#58cc02] hover:text-[#1f2430] dark:border-border dark:bg-secondary/60 dark:text-muted-foreground dark:hover:text-foreground"
                                  >
                                    Read lesson
                                  </Link>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedId((prev) =>
                                      prev === ch.id ? null : ch.id,
                                    )
                                  }
                                  className={cn(
                                    "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13px] font-extrabold transition-all",
                                    isOpen
                                      ? "border border-[#e5e7eb] bg-white text-[#1f2430] dark:border-border dark:bg-secondary dark:text-foreground"
                                      : "border-b-4 border-[#3c8c02] bg-[#58cc02] text-[#123000] hover:bg-[#65dc0d] active:translate-y-[1px] active:border-b-2",
                                  )}
                                >
                                  {isOpen ? (
                                    <>
                                      Hide
                                      <ChevronUp className="size-4" />
                                    </>
                                  ) : (
                                    <>
                                      {solved ? "Review" : "Solve"}
                                      <ArrowRight className="size-4" />
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Inline Interactive Challenge Solver */}
                            {isOpen ? (
                              <div className="border-t border-border/60 p-4 sm:p-5">
                                <ChallengeCard
                                  challenge={ch}
                                  alreadyCompleted={solved}
                                  accessToken={accessToken}
                                  onCompleted={() => {
                                    setSolvedIds((prev) => new Set(prev).add(ch.id));
                                  }}
                                />
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
