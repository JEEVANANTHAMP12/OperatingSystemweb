import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Binary,
  BookOpen,
  Clock,
  Cpu,
  FolderTree,
  GitBranch,
  Loader2,
  Network,
  Play,
  ShieldCheck,
  Star,
  Terminal,
  Trophy,
} from "lucide-react";

import { CurriculumAccordion } from "@/src/components/curriculum/CurriculumAccordion";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  getChallenges,
  getCurriculum,
  getUserChallengeProgress,
  getUserProgress,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import { calculateTotalXp, DEFAULT_CHALLENGE_XP } from "@/lib/xp";
import type {
  ChallengeRecord,
  LessonSummary,
  ModuleWithLessons,
  ProgressRecord,
  UserChallengeProgressRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const MODULE_ICONS = [
  { icon: Cpu, bg: "bg-primary/10 text-primary" },
  { icon: GitBranch, bg: "bg-primary/10 text-primary" },
  { icon: Binary, bg: "bg-primary/10 text-primary" },
  { icon: FolderTree, bg: "bg-primary/10 text-primary" },
  { icon: Network, bg: "bg-primary/10 text-primary" },
  { icon: ShieldCheck, bg: "bg-primary/10 text-primary" },
];

function parseMinutes(duration: string): number {
  const n = Number.parseInt(duration, 10);
  return Number.isFinite(n) ? n : 0;
}

function formatTotalDuration(lessons: LessonSummary[]): string {
  const total = lessons.reduce((sum, l) => sum + parseMinutes(l.duration), 0);
  if (total === 0) return "~15m";
  if (total < 60) return `~${total}m`;
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  return mins > 0 ? `~${hrs}h ${mins}m` : `~${hrs}h`;
}

function levelBadgeClass(level: string): string {
  const lower = level.toLowerCase();
  if (lower.includes("beginner")) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (lower.includes("intermediate")) {
    return "border-primary/30 bg-primary/10 text-primary";
  }
  return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
}

export function CurriculumPage() {
  const { accessToken } = useAuth();
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<
    UserChallengeProgressRecord[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getCurriculum(),
      getUserProgress(accessToken).catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your saved progress.",
          );
        }
        return [] as ProgressRecord[];
      }),
      accessToken
        ? getUserChallengeProgress(accessToken).catch(
            () => [] as UserChallengeProgressRecord[],
          )
        : Promise.resolve([] as UserChallengeProgressRecord[]),
      accessToken
        ? getChallenges().catch(() => [] as ChallengeRecord[])
        : Promise.resolve([] as ChallengeRecord[]),
    ]).then(([curriculum, nextProgress, nextChallengeProgress, nextChallenges]) => {
      if (!active) return;
      setModules(curriculum.modules);
      setLessons(curriculum.lessons);
      if (curriculum.error) setError(curriculum.error);
      setProgress(nextProgress);
      setChallengeProgress(nextChallengeProgress);
      setChallenges(nextChallenges);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [accessToken]);

  const completedIds = new Set(
    progress.filter((row) => row.completed).map((row) => row.lesson_id),
  );
  const completedCount = lessons.filter((l) => completedIds.has(l.id)).length;
  const overallPercent = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;
  const challengeXpById = new Map(challenges.map((c) => [c.id, c.xp_points]));
  const challengeXp = challengeProgress
    .filter((row) => row.completed)
    .reduce(
      (sum, row) => sum + (challengeXpById.get(row.challenge_id) ?? DEFAULT_CHALLENGE_XP),
      0,
    );
  const totalXp = calculateTotalXp(completedCount, challengeXp);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      {/* Hero */}
      <div className="animate-os-fade-up flex flex-col gap-8 rounded-[32px] border border-border/80 bg-gradient-to-b from-[#f2f6fc] via-[#eff4fc] to-[#eaf1fb] p-6 shadow-xs dark:from-[#0f172a] dark:via-[#111c33] dark:to-[#13203b] sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <Badge
            variant="secondary"
            className="bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground"
          >
            Learning Path
          </Badge>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl lg:text-[2.6rem]">
            Operating Systems Curriculum
          </h1>
          <p className="mt-2.5 text-base text-muted-foreground">
            A structured path to master Operating Systems, from fundamentals to
            advanced kernel concepts.
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-3 rounded-2xl border border-border/80 bg-card/90 px-5 py-4 shadow-xs backdrop-blur-sm lg:flex">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Terminal className="size-5" />
          </span>
          <div className="font-mono text-xs">
            <p className="text-muted-foreground">$ uname -a</p>
            <p className="font-semibold text-accent-foreground">OS.learn kernel-track</p>
          </div>
        </div>
      </div>

      {error ? (
        <div className="mt-8">
          <SetupNotice message={error} />
        </div>
      ) : null}

      {loading ? (
        <div className="mt-12 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading curriculum...
        </div>
      ) : (
        <>
          {/* 4-column Stats Bar */}
          <div className="mt-8 grid gap-3 rounded-2xl border border-border/70 bg-background p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-3.5 rounded-xl p-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{modules.length} Modules</p>
                <p className="text-xs text-muted-foreground">Complete all modules</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl p-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Play className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{lessons.length} Lessons</p>
                <p className="text-xs text-muted-foreground">In total</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl p-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Trophy className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{overallPercent}% Progress</p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-primary/65 transition-all"
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl p-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Star className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{totalXp} XP</p>
                <p className="text-xs text-muted-foreground">Earn XP as you learn</p>
              </div>
            </div>
          </div>

          {/* Interactive Curriculum Accordion */}
          <div className="mt-8">
            <CurriculumAccordion
              modules={modules}
              completedIds={completedIds}
              totalLessons={lessons.length}
              overallPercent={overallPercent}
            />
          </div>

          {/* 3-column Module Grid */}
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {modules.map((mod, index) => {
              const style = MODULE_ICONS[index % MODULE_ICONS.length];
              const Icon = style.icon;
              const done = mod.lessons.filter((l) => completedIds.has(l.id)).length;
              const modPercent = mod.lessons.length
                ? Math.round((done / mod.lessons.length) * 100)
                : 0;
              const level = mod.lessons[0]?.level ?? "Beginner";
              const firstLesson =
                mod.lessons.find((l) => !completedIds.has(l.id)) ?? mod.lessons[0];

              return (
                <div
                  key={mod.id}
                  className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-background p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "grid size-11 shrink-0 place-items-center rounded-xl",
                            style.bg,
                          )}
                        >
                          <Icon className="size-5" />
                        </span>
                        <div>
                          <h2 className="text-base font-semibold leading-snug">
                            {mod.title}
                          </h2>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn("shrink-0 text-[10px]", levelBadgeClass(level))}
                      >
                        {level}
                      </Badge>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Play className="size-3" />
                        {mod.lessons.length} lesson{mod.lessons.length === 1 ? "" : "s"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {formatTotalDuration(mod.lessons)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex flex-1 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-primary to-primary/65 transition-all"
                            style={{ width: `${modPercent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {modPercent}%
                        </span>
                      </div>

                      <Link
                        to={firstLesson ? `/learn/${firstLesson.slug}` : "/learn"}
                        className={cn(
                          buttonVariants({ size: "sm" }),
                          "h-8 shrink-0 px-3 text-xs",
                        )}
                      >
                        {done > 0 && done < mod.lessons.length
                          ? "Continue"
                          : "Start Module"}
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[28px] border border-border/80 bg-muted p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-xs">
                <Trophy className="size-5" />
              </span>
              <div>
                <p className="font-heading text-base font-medium tracking-[-0.015em]">
                  Complete your curriculum and become an OS expert!
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Track your progress, earn XP, and unlock achievements.
                </p>
              </div>
            </div>
            <Link
              to="/dashboard"
              className={cn(
                buttonVariants({ size: "default" }),
                "h-10 shrink-0 rounded-full px-5 text-xs",
              )}
            >
              View Progress
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
