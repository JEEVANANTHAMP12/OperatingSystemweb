import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Search,
} from "lucide-react";

import { AccountMenu } from "@/components/account-menu";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { mdxComponents } from "@/components/mdx-content";
import { SetupNotice } from "@/components/setup-notice";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getCurriculum,
  getDashboard,
  getLessonBySlug,
  getUserProgress,
  updateLessonProgress,
  type ProgressSummary,
} from "@/lib/api-service";
import { useAuth } from "@/lib/auth-context";
import {
  getLessonDiagramKey,
  getLessonLocalVideoUrl,
  getLessonTakeaways,
  getLessonVideoId,
  withoutAsciiArt,
  withoutDiagramSection,
  withoutHandsOnPractice,
  withoutVideoWalkthrough,
} from "@/lib/lesson";
import { rehypeCHighlight } from "@/lib/rehype-c-highlight";
import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { calculateTotalXp } from "@/lib/xp";
import { LessonDiagram } from "@/src/components/learn/LessonDiagram";
import { KeyTakeaways, LessonVideo } from "@/src/components/learn/LessonMedia";
import { TakeNotes } from "@/src/components/learn/TakeNotes";
import { NotFoundPage } from "@/src/pages/NotFoundPage";

type FullLesson = LessonDetail & { module: ModuleRecord };

function computeStreakDays(progress: ProgressRecord[]): number {
  const days = new Set(
    progress
      .filter((row) => row.completed && row.completed_at)
      .map((row) => new Date(row.completed_at as string).toDateString()),
  );
  if (days.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  if (!days.has(cursor.toDateString())) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(cursor.toDateString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function LessonPanelSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="rounded-[16px] border border-[#e5e7eb] bg-white p-6">
        <div className="h-4 w-44 rounded-full bg-[#eef0f3]" />
        <div className="mt-3 h-9 w-2/3 rounded-[10px] bg-[#eef0f3]" />
        <div className="mt-5 h-2.5 w-full rounded-full bg-[#eef0f3]" />
        <div className="mt-4 flex items-center justify-between">
          <div className="h-4 w-40 rounded bg-[#eef0f3]" />
          <div className="h-11 w-36 rounded-[12px] bg-[#eef0f3]" />
        </div>
      </div>
      <div className="h-24 rounded-[16px] bg-[#fff1ec]" />
      <div className="h-72 rounded-[16px] border border-[#e5e7eb] bg-white" />
    </div>
  );
}

function ModernSidebar({
  modules,
  completedIds,
  activeLessonId,
  activeModuleId,
  completedCount,
  totalCount,
  percent,
  streakDays,
  completedModulesCount,
  onNavigateLesson,
}: {
  modules: ModuleWithLessons[];
  completedIds: Set<string>;
  activeLessonId: string | null;
  activeModuleId: string | null;
  completedCount: number;
  totalCount: number;
  percent: number;
  streakDays: number;
  completedModulesCount: number;
  onNavigateLesson?: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(activeModuleId);

  useEffect(() => {
    if (activeModuleId) setExpandedId(activeModuleId);
  }, [activeModuleId]);

  return (
    <div className="flex w-full flex-col">
      {/* Your progress section */}
      <div className="flex w-full flex-col items-start gap-4 border-b border-solid border-[#e5e7eb] px-5 py-5 dark:border-border">
        <span className="font-['Nunito',system-ui,sans-serif] text-[16px] font-extrabold leading-[22px] text-[#1f2430] dark:text-foreground">
          Your progress
        </span>

        <div className="flex w-full flex-col items-start gap-1">
          <span className="font-['Nunito',system-ui,sans-serif] text-[30px] font-extrabold leading-[36px] tabular-nums text-[#1f2430] dark:text-foreground">
            {completedCount} of {totalCount}
          </span>
          <span className="font-['Nunito',system-ui,sans-serif] text-[14px] font-semibold leading-[20px] text-[#6b7280] dark:text-muted-foreground">
            lessons completed
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
          <div
            className="h-2.5 rounded-full bg-[#58cc02] transition-all duration-300"
            style={{ width: `${Math.max(percent, completedCount > 0 ? 4 : 0)}%` }}
          />
        </div>

        <div className="grid w-full grid-cols-2 gap-3">
          <div className="flex flex-col items-start gap-1 rounded-[12px] bg-[#f6f7f9] px-3 py-3 dark:bg-secondary/50">
            <span className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold leading-[24px] tabular-nums text-[#1f2430] dark:text-foreground">
              {percent}%
            </span>
            <span className="font-['Nunito',system-ui,sans-serif] text-[12px] font-bold leading-[16px] text-[#6b7280] dark:text-muted-foreground">
              Progress
            </span>
          </div>
          <div className="flex flex-col items-start gap-1 rounded-[12px] bg-[#f6f7f9] px-3 py-3 dark:bg-secondary/50">
            <span className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold leading-[24px] tabular-nums text-[#1f2430] dark:text-foreground">
              {streakDays} {streakDays === 1 ? "day" : "days"}
            </span>
            <span className="font-['Nunito',system-ui,sans-serif] text-[12px] font-bold leading-[16px] text-[#6b7280] dark:text-muted-foreground">
              Streak
            </span>
          </div>
          <div className="flex flex-col items-start gap-1 rounded-[12px] bg-[#f6f7f9] px-3 py-3 dark:bg-secondary/50">
            <span className="whitespace-nowrap font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold leading-[24px] tabular-nums text-[#1f2430] dark:text-foreground">
              {completedModulesCount}/{modules.length}
            </span>
            <span className="font-['Nunito',system-ui,sans-serif] text-[12px] font-bold leading-[16px] text-[#6b7280] dark:text-muted-foreground">
              Modules
            </span>
          </div>
          <div className="flex flex-col items-start gap-1 rounded-[12px] bg-[#f6f7f9] px-3 py-3 dark:bg-secondary/50">
            <span className="font-['Nunito',system-ui,sans-serif] text-[18px] font-extrabold leading-[24px] tabular-nums text-[#1f2430] dark:text-foreground">
              {totalCount - completedCount}
            </span>
            <span className="font-['Nunito',system-ui,sans-serif] text-[12px] font-bold leading-[16px] text-[#6b7280] dark:text-muted-foreground">
              Left to read
            </span>
          </div>
        </div>
      </div>

      {/* Modules section */}
      <div className="flex w-full flex-col items-start gap-1 px-3 py-4">
        <div className="flex w-full flex-col items-start gap-0.5 px-2 pb-2 pt-1">
          <span className="font-['Nunito',system-ui,sans-serif] text-[16px] font-extrabold leading-[22px] text-[#1f2430] dark:text-foreground">
            Modules
          </span>
          <span className="font-['Nunito',system-ui,sans-serif] text-[13px] font-semibold leading-[18px] text-[#6b7280] dark:text-muted-foreground">
            Choose a module or lesson
          </span>
        </div>

        {modules.map((mod, mIdx) => {
          const modCompleted = mod.lessons.filter((l) =>
            completedIds.has(l.id),
          ).length;
          const modTotal = mod.lessons.length;
          const modRatio = modTotal > 0 ? modCompleted / modTotal : 0;
          const allDone = modTotal > 0 && modCompleted === modTotal;
          const isCurrentModule = mod.id === activeModuleId;
          const isExpanded = expandedId === mod.id;
          const ringRadius = 13.5;
          const ringCirc = 2 * Math.PI * ringRadius;
          const ringOffset = ringCirc * (1 - modRatio);

          return (
            <div
              key={mod.id}
              className={cn(
                "flex w-full flex-col rounded-[12px] transition-colors",
                isCurrentModule && "bg-[#eefbe3] p-1.5 dark:bg-emerald-500/12",
              )}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedId((prev) => (prev === mod.id ? null : mod.id))
                }
                aria-expanded={isExpanded}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] px-2 py-2 text-left transition-colors hover:bg-[#f6f7f9]/80 dark:hover:bg-muted/60"
              >
                {allDone ? (
                  <span
                    title="100% complete"
                    className="flex size-8 flex-none items-center justify-center rounded-full bg-[#58cc02] text-[#173a00]"
                  >
                    <Check className="size-4 stroke-[3]" aria-hidden="true" />
                  </span>
                ) : (
                  <span
                    title={`${Math.round(modRatio * 100)}% complete (${modCompleted}/${modTotal})`}
                    className="relative flex size-8 flex-none items-center justify-center rounded-full bg-white dark:bg-card"
                  >
                    <svg
                      viewBox="0 0 32 32"
                      className="size-8 -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="16"
                        cy="16"
                        r={ringRadius}
                        fill="none"
                        strokeWidth="3"
                        className="stroke-[#e5e7eb] dark:stroke-muted"
                      />
                      {modRatio > 0 ? (
                        <circle
                          cx="16"
                          cy="16"
                          r={ringRadius}
                          fill="none"
                          stroke="#58cc02"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeDasharray={ringCirc}
                          strokeDashoffset={ringOffset}
                          className="transition-[stroke-dashoffset] duration-300"
                        />
                      ) : null}
                    </svg>
                    <span
                      className={cn(
                        "absolute font-['Nunito',system-ui,sans-serif] text-[12px] font-extrabold leading-none tabular-nums",
                        modRatio > 0
                          ? "text-[#2b6b00] dark:text-emerald-400"
                          : isCurrentModule
                            ? "text-[#1f2430] dark:text-foreground"
                            : "text-[#6b7280] dark:text-muted-foreground",
                      )}
                    >
                      {mIdx + 1}
                    </span>
                  </span>
                )}

                <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="w-full truncate font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold leading-[20px] text-[#1f2430] dark:text-foreground">
                    {mIdx + 1}. {mod.title.replace(/^module\s+\d+\s*[:.-]?\s*/i, "")}
                  </span>
                  <span className="font-['Nunito',system-ui,sans-serif] text-[13px] font-semibold leading-[18px] tabular-nums text-[#6b7280] dark:text-muted-foreground">
                    {modCompleted} of {mod.lessons.length} lessons
                  </span>
                </div>

                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-[#6b7280] transition-transform duration-200 dark:text-muted-foreground",
                    isExpanded && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {isExpanded ? (
                <div className="mt-1 flex flex-col gap-1 px-1 pb-1">
                  {mod.lessons.map((item, lIdx) => {
                    const done = completedIds.has(item.id);
                    const isActive = item.id === activeLessonId;
                    return (
                      <Link
                        key={item.id}
                        to={`/learn/${item.slug}`}
                        onClick={onNavigateLesson}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 transition-colors",
                          isActive
                            ? "bg-white dark:bg-card"
                            : "hover:bg-white/60 dark:hover:bg-card/50",
                        )}
                      >
                        {done ? (
                          <span
                            title="Completed"
                            className="flex size-6 flex-none items-center justify-center rounded-full bg-[#58cc02] text-[#123000]"
                          >
                            <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                          </span>
                        ) : isActive ? (
                          <span
                            title="Currently reading (not completed yet)"
                            className="flex size-6 flex-none items-center justify-center rounded-full border-2 border-solid border-[#d1d5db] bg-white dark:border-border dark:bg-card"
                          >
                            <span className="size-2 rounded-full bg-[#58cc02]" />
                          </span>
                        ) : (
                          <span className="flex size-6 flex-none rounded-full border-2 border-solid border-[#d1d5db] bg-white dark:border-border dark:bg-card" />
                        )}
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate font-['Nunito',system-ui,sans-serif] text-[14px] leading-[20px]",
                            isActive
                              ? "font-extrabold text-[#1f2430] dark:text-foreground"
                              : done
                                ? "font-bold text-[#1f2430] dark:text-foreground"
                                : "font-semibold text-[#6b7280] dark:text-muted-foreground",
                          )}
                        >
                          {mIdx + 1}.{lIdx + 1}{" "}
                          {item.title.replace(/^\d+(?:\.\d+)?\s+/, "")}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 font-['Nunito',system-ui,sans-serif] text-[12px] font-bold tabular-nums",
                            done
                              ? "rounded-full bg-[#eefbe3] px-2 py-0.5 text-[#2b6b00] dark:bg-[#58cc02]/15 dark:text-[#74eb1f]"
                              : isActive
                                ? "text-[#1f2430] dark:text-foreground"
                                : "text-[#6b7280] dark:text-muted-foreground",
                          )}
                        >
                          {done ? "Done" : item.duration}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LearnPage() {
  const { slug } = useParams<{ slug?: string }>();
  const requestedSlug = slug?.replace(/^\d+-/, "");
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    profile,
    initials,
    isAdmin,
    loading: authLoading,
    signingOut,
    signOut,
    accessToken,
  } = useAuth();

  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fallbackSlug, setFallbackSlug] = useState<string | null>(null);

  const [lesson, setLesson] = useState<FullLesson | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [serverSummary, setServerSummary] = useState<ProgressSummary | null>(
    null,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const previousSlugRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    getCurriculum().then((curriculum) => {
      if (!active) return;
      setModules(curriculum.modules);
      setLessons(curriculum.lessons);
      setError(curriculum.error);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setProgressError(null);

    if (!accessToken) {
      setProgress([]);
      setServerSummary(null);
      return;
    }

    getUserProgress(accessToken)
      .then((nextProgress) => {
        if (!active) return;
        setProgress(nextProgress);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setProgressError(
          err instanceof Error
            ? err.message
            : "Unable to load your saved progress.",
        );
      });

    getDashboard(accessToken)
      .then((dash) => {
        if (!active) return;
        const total = dash.stats.lessonsTotal;
        const done = dash.stats.lessonsCompleted;
        setServerSummary({
          lessonsCompleted: done,
          lessonsTotal: total,
          completionPct: total > 0 ? Math.round((done / total) * 100) : 0,
          xpEarned: dash.stats.xpEarned,
          streakDays: dash.stats.streakDays,
          challengesCompleted: dash.stats.challengesCompleted,
        });
      })
      .catch(() => {
        // Non-fatal: fall back to locally derived lesson progress stats.
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  const completedIds = useMemo(
    () =>
      new Set(
        progress.filter((row) => row.completed).map((row) => row.lesson_id),
      ),
    [progress],
  );

  const completedCount = lessons.filter((item) =>
    completedIds.has(item.id),
  ).length;
  const percent =
    serverSummary && serverSummary.lessonsCompleted === completedCount && serverSummary.lessonsTotal > 0
      ? serverSummary.completionPct
      : lessons.length
        ? Math.round((completedCount / lessons.length) * 100)
        : 0;
  const streakDays =
    serverSummary && serverSummary.lessonsCompleted === completedCount
      ? serverSummary.streakDays
      : computeStreakDays(progress);
  const xp =
    serverSummary && serverSummary.lessonsCompleted === completedCount
      ? serverSummary.xpEarned
      : calculateTotalXp(completedCount, 0);
  const completedModulesCount = useMemo(
    () =>
      modules.filter(
        (m) =>
          m.lessons.length > 0 &&
          m.lessons.every((l) => completedIds.has(l.id)),
      ).length,
    [modules, completedIds],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return lessons
      .filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [searchQuery, lessons]);

  useEffect(() => {
    if (requestedSlug) {
      setFallbackSlug(requestedSlug);
      return;
    }
    if (lessons.length === 0) return;
    if (fallbackSlug) {
      navigate(`/learn/${fallbackSlug}`, { replace: true });
      return;
    }
    const nextLesson =
      lessons.find((item) => !completedIds.has(item.id)) ?? lessons[0];
    setFallbackSlug(nextLesson.slug);
    navigate(`/learn/${nextLesson.slug}`, { replace: true });
  }, [requestedSlug, fallbackSlug, lessons, completedIds, navigate]);

  const targetSlug = requestedSlug ?? fallbackSlug;
  const activeSummary = useMemo(
    () => lessons.find((item) => item.slug === targetSlug) ?? null,
    [lessons, targetSlug],
  );
  const activeSlug = activeSummary?.slug ?? null;

  const slugIsValid =
    !requestedSlug || loading || lessons.length === 0 || Boolean(activeSummary);

  useEffect(() => {
    if (!activeSlug) return;
    let active = true;
    setRewardNotice(null);
    setDetailLoading(true);
    setDetailError(null);
    setLesson(null);

    getLessonBySlug(activeSlug).then((result) => {
      if (!active) return;
      setLesson(result.lesson);
      setDetailError(result.error);
      setDetailLoading(false);
    });

    return () => {
      active = false;
    };
  }, [activeSlug]);

  useEffect(() => {
    if (previousSlugRef.current && previousSlugRef.current !== activeSlug) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    previousSlugRef.current = activeSlug;
  }, [activeSlug]);

  useEffect(() => {
    if (lesson?.title) {
      document.title = `${lesson.title} — OSLearn`;
    } else {
      document.title = "Curriculum — OSLearn";
    }
  }, [lesson?.title]);

  // Redirect admins to the console and handle explicit sign-out cleanly.
  // Visitors who are not signed in can browse all lessons read-only.
  if (signingOut) {
    return <Navigate to="/login" replace />;
  }
  if (!authLoading && isAdmin) {
    return <Navigate to="/admin" replace />;
  }
  if (!slugIsValid) {
    return <NotFoundPage />;
  }

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  const activeIndex = activeSummary
    ? lessons.findIndex((item) => item.id === activeSummary.id)
    : -1;
  const previous = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const next =
    activeIndex >= 0 && activeIndex < lessons.length - 1
      ? lessons[activeIndex + 1]
      : null;

  const activeModuleId = activeSummary?.module_id ?? null;
  const moduleIndex = activeModuleId
    ? modules.findIndex((module) => module.id === activeModuleId)
    : -1;
  const activeModule = moduleIndex >= 0 ? modules[moduleIndex] : null;
  const lessonIndexInModule =
    activeModule && activeSummary
      ? Math.max(
          1,
          activeModule.lessons.findIndex((l) => l.id === activeSummary.id) + 1,
        )
      : 1;

  const isCompleted = lesson
    ? progress.some((row) => row.lesson_id === lesson.id && row.completed)
    : false;
  const activeModuleCompletedCount = activeModule
    ? activeModule.lessons.filter((l) => completedIds.has(l.id)).length
    : 0;
  const activeModuleTotalCount = activeModule?.lessons.length ?? 0;
  const moduleProgressPct =
    activeModuleTotalCount > 0
      ? Math.round((activeModuleCompletedCount / activeModuleTotalCount) * 100)
      : isCompleted
        ? 100
        : 0;

  const videoId = lesson ? getLessonVideoId(lesson.content) : null;
  const localVideoUrl = lesson ? getLessonLocalVideoUrl(lesson.content) : null;
  const diagramKey = lesson ? getLessonDiagramKey(lesson.slug) : null;
  const displayContent = lesson
    ? videoId || localVideoUrl
      ? withoutVideoWalkthrough(lesson.content)
      : lesson.content
    : "";
  const readingContent = withoutHandsOnPractice(
    withoutAsciiArt(
      diagramKey ? withoutDiagramSection(displayContent) : displayContent,
    ),
  );
  const takeaways = lesson
    ? getLessonTakeaways(readingContent, {
        title: lesson.title,
        module: lesson.module.title,
        description: lesson.description,
      })
    : [];

  async function handleToggleProgress() {
    if (!lesson) return;

    if (!accessToken) {
      navigate(
        `/login?callbackUrl=${encodeURIComponent(`/learn/${lesson.slug}`)}`,
      );
      return;
    }

    const nextCompleted = !isCompleted;
    const nowIso = new Date().toISOString();
    const previousProgress = progress;
    const optimisticRecord: ProgressRecord = {
      id: `optimistic-${lesson.id}`,
      user_id: user?.id ?? "",
      lesson_id: lesson.id,
      completed: nextCompleted,
      completed_at: nextCompleted ? nowIso : null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setProgressError(null);
    setRewardNotice(null);
    setProgress((current) => [
      ...current.filter((row) => row.lesson_id !== lesson.id),
      optimisticRecord,
    ]);

    setSaving(true);
    try {
      const response = await updateLessonProgress(
        accessToken,
        lesson.id,
        nextCompleted,
      );
      setProgress((current) => [
        ...current.filter((row) => row.lesson_id !== lesson.id),
        response.progress,
      ]);
      if (response.summary) {
        setServerSummary(response.summary);
      }

      const rewards: string[] = [];
      if (response.newlyIssuedCertification) {
        rewards.push(
          `Module certificate unlocked (${response.newlyIssuedCertification.certificate_code})`,
        );
      }
      const newBadges = (response.newlyAwardedBadges ?? []).filter(
        (b) => b.isNew,
      );
      if (newBadges.length > 0) {
        rewards.push(
          `Badge${newBadges.length > 1 ? "s" : ""} unlocked: ${newBadges.map((b) => b.badge.name).join(", ")}`,
        );
      }
      if (rewards.length > 0) {
        setRewardNotice(rewards.join(" · "));
      }
    } catch (err) {
      setProgress(previousProgress);
      setProgressError(
        err instanceof Error
          ? err.message
          : "Failed to save lesson progress. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#f6f7f9] font-['Nunito',system-ui,sans-serif] text-[#1f2430] dark:bg-background dark:text-foreground">
      {/* Lesson Reader Header */}
      <header className="sticky top-0 z-40 flex h-16 w-full flex-none items-center gap-3 border-b border-solid border-[#e5e7eb] bg-white px-4 dark:border-border dark:bg-card sm:gap-6 sm:px-8">
        <Link
          to="/learn"
          aria-label="OSLearn Home"
          className="shrink-0 rounded-[12px] transition-opacity hover:opacity-85"
        >
          <BrandLogo size="md" />
        </Link>

        {/* Live Lesson Search */}
        <div className="relative hidden flex-1 items-center justify-center md:flex">
          <div className="relative w-full max-w-[420px]">
            <div className="flex h-10 w-full items-center gap-2 rounded-[12px] border border-solid border-[#e5e7eb] bg-[#f6f7f9] px-3 transition-colors focus-within:border-[#58cc02] focus-within:bg-white dark:border-border dark:bg-secondary/60 dark:focus-within:bg-background">
              <Search className="size-[18px] shrink-0 text-[#6b7280] dark:text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
                placeholder="Search lessons"
                aria-label="Search lessons"
                className="min-w-0 grow bg-transparent font-['Nunito',system-ui,sans-serif] text-[15px] font-semibold leading-[20px] text-[#1f2430] outline-none placeholder:text-[#6b7280] dark:text-foreground dark:placeholder:text-muted-foreground"
              />
            </div>

            {searchOpen && searchQuery.trim().length > 0 ? (
              <div className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-[14px] border border-solid border-[#e5e7eb] bg-white p-1.5 shadow-lg dark:border-border dark:bg-card">
                {searchResults.length > 0 ? (
                  searchResults.map((item) => (
                    <Link
                      key={item.id}
                      to={`/learn/${item.slug}`}
                      onClick={() => {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }}
                      className="flex items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left transition-colors hover:bg-[#eefbe3] dark:hover:bg-emerald-500/15"
                    >
                      <span className="min-w-0 truncate text-[14px] font-bold text-[#1f2430] dark:text-foreground">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-[12px] font-bold text-[#6b7280] dark:text-muted-foreground">
                        {item.duration}
                      </span>
                    </Link>
                  ))
                ) : (
                  <p className="px-3 py-2 text-[13px] font-semibold text-[#6b7280] dark:text-muted-foreground">
                    No lessons found for &ldquo;{searchQuery}&rdquo;
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5 md:ml-0">
          <Link
            to="/practice"
            className="hidden h-9 items-center gap-1.5 rounded-[10px] border border-[#e5e7eb] bg-[#f6f7f9] px-3 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] hover:bg-[#eefbe3] hover:text-[#2b6b00] dark:border-border dark:bg-secondary/60 dark:text-foreground dark:hover:border-[#58cc02]/60 dark:hover:bg-[#58cc02]/15 dark:hover:text-[#74eb1f] sm:inline-flex"
          >
            Practice
          </Link>
          <span
            title="Current streak"
            className="inline-flex items-center rounded-[12px] bg-[#fff4d6] px-3 py-1.5 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold leading-[20px] text-[#8a5a00] tabular-nums dark:bg-amber-500/15 dark:text-amber-300"
          >
            🔥 {streakDays}
          </span>
          <span
            title="Total XP"
            className="inline-flex items-center rounded-[12px] bg-[#f1eaff] px-3 py-1.5 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold leading-[20px] text-[#5b2bb5] tabular-nums dark:bg-violet-500/15 dark:text-violet-300"
          >
            {xp} XP
          </span>
          <ThemeToggle />
          {user ? (
            <AccountMenu
              fullName={profile.fullName}
              email={user.email}
              avatarUrl={profile.avatarUrl}
              initials={initials}
              isAdmin={isAdmin}
              context="learner"
              signingOut={signingOut}
              onSignOut={handleSignOut}
            />
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to={`/login?callbackUrl=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                className="inline-flex h-9 items-center rounded-[10px] border border-[#e5e7eb] bg-white px-3 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] hover:bg-[#eefbe3] hover:text-[#2b6b00] dark:border-border dark:bg-card dark:text-foreground"
              >
                Log in
              </Link>
              <Link
                to={`/register?callbackUrl=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                className="hidden h-9 items-center rounded-[10px] bg-[#58cc02] px-3.5 text-[13px] font-extrabold text-[#173a00] transition-colors hover:bg-[#61d800] sm:inline-flex"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="w-full flex-1 px-4 pb-24 pt-6 sm:px-8 lg:pl-[332px] lg:pr-8">
        {error || progressError ? (
          <div className="mx-auto mb-5 max-w-[1040px] space-y-3">
            {error ? <SetupNotice message={error} /> : null}
            {progressError ? <SetupNotice message={progressError} /> : null}
          </div>
        ) : null}

        {loading ? (
          <div className="mx-auto flex max-w-[1040px] items-center gap-2 py-12 text-sm text-[#6b7280]">
            <Loader2 className="size-4 animate-spin text-[#58cc02]" />
            Loading your lessons...
          </div>
        ) : modules.length === 0 ? (
          <div className="mx-auto max-w-[1040px] rounded-[16px] border border-dashed border-[#e5e7eb] bg-white p-10 text-center">
            <BookOpen className="mx-auto size-6 text-[#6b7280]" />
            <p className="mt-3 text-sm font-bold">No lessons yet</p>
            <p className="mt-1 text-sm text-[#6b7280]">
              Run <code className="rounded bg-[#f6f7f9] px-1.5 py-0.5">npm run db:seed</code>{" "}
              to load the curriculum.
            </p>
          </div>
        ) : (
          <>
            {/* Fixed Full-Height Left Sidebar */}
            <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-[300px] overflow-y-auto overscroll-contain border-r border-solid border-[#e5e7eb] bg-white [scrollbar-color:#d1d5db_transparent] [scrollbar-width:thin] dark:border-border dark:bg-card dark:[scrollbar-color:#334155_transparent] lg:block">
              <ModernSidebar
                modules={modules}
                completedIds={completedIds}
                activeLessonId={lesson?.id ?? activeSummary?.id ?? null}
                activeModuleId={activeModuleId}
                completedCount={completedCount}
                totalCount={lessons.length}
                percent={percent}
                streakDays={streakDays}
                completedModulesCount={completedModulesCount}
              />
            </aside>

            {/* Main Lesson Area */}
            <main id="lesson-panel" className="mx-auto min-w-0 max-w-[1040px] space-y-6">
              {/* Mobile Modules Drawer Trigger */}
              <div className="flex items-center justify-between lg:hidden">
                <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                  <SheetTrigger className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-solid border-[#e5e7eb] bg-white px-4 font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold text-[#1f2430] dark:border-border dark:bg-card dark:text-foreground">
                    <BookOpen className="size-4 text-[#58cc02]" />
                    <span>
                      Modules ({completedCount}/{lessons.length})
                    </span>
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="w-[320px] overflow-y-auto bg-[#f6f7f9] p-4 dark:bg-background sm:w-[360px]"
                  >
                    <SheetTitle className="sr-only">Modules</SheetTitle>
                    <ModernSidebar
                      modules={modules}
                      completedIds={completedIds}
                      activeLessonId={lesson?.id ?? activeSummary?.id ?? null}
                      activeModuleId={activeModuleId}
                      completedCount={completedCount}
                      totalCount={lessons.length}
                      percent={percent}
                      streakDays={streakDays}
                      completedModulesCount={completedModulesCount}
                      onNavigateLesson={() => setMobileSheetOpen(false)}
                    />
                  </SheetContent>
                </Sheet>
              </div>

              {detailLoading ? <LessonPanelSkeleton /> : null}

              {!detailLoading && detailError ? (
                <SetupNotice message={detailError} />
              ) : null}

              {!detailLoading && !detailError && lesson ? (
                <>
                  {/* Lesson Header Card */}
                  <section className="flex w-full flex-col gap-4 rounded-[16px] border border-solid border-[#e5e7eb] bg-white px-5 py-5 dark:border-border dark:bg-card sm:px-6 sm:py-6">
                    <div className="flex flex-col gap-2">
                      <span className="font-['Nunito',system-ui,sans-serif] text-[14px] font-bold leading-[20px] text-[#6b7280] dark:text-muted-foreground">
                        Module {Math.max(1, moduleIndex + 1)} · Lesson{" "}
                        {lessonIndexInModule} of{" "}
                        {activeModule?.lessons.length ?? 1} · {lesson.duration}
                      </span>
                      <h1 className="font-['Nunito',system-ui,sans-serif] text-[28px] font-extrabold leading-[34px] text-[#1f2430] dark:text-foreground sm:text-[34px] sm:leading-[40px]">
                        {lesson.title}
                      </h1>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-['Nunito',system-ui,sans-serif] text-[14px] font-bold leading-[20px] text-[#4b5263] dark:text-muted-foreground">
                          Module progress ({activeModuleCompletedCount}/{activeModuleTotalCount} lessons)
                        </span>
                        <span className="font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold leading-[20px] tabular-nums text-[#2b6b00] dark:text-emerald-400">
                          {moduleProgressPct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-muted">
                        <div
                          className="h-2.5 rounded-full bg-[#58cc02] transition-all duration-300"
                          style={{ width: `${moduleProgressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-['Nunito',system-ui,sans-serif] text-[15px] font-semibold leading-[22px] text-[#4b5263] dark:text-muted-foreground">
                        <Clock className="size-4" aria-hidden="true" />
                        {lesson.duration} read · {lesson.level}
                      </span>
                      <button
                        type="button"
                        onClick={handleToggleProgress}
                        disabled={saving}
                        className={cn(
                          "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[12px] px-5 font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold leading-[20px] transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-70",
                          isCompleted
                            ? "border-2 border-solid border-[#cdeeb0] bg-[#eefbe3] text-[#2b6b00] hover:bg-[#e1f6ce] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                            : "bg-[#58cc02] text-[#173a00] hover:bg-[#61d800] active:translate-y-[1px]",
                        )}
                      >
                        {saving ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : isCompleted ? (
                          <CheckCircle2 className="size-4" />
                        ) : null}
                        <span>
                          {!user
                            ? "Sign in to save progress"
                            : isCompleted
                              ? "Done ✓"
                              : "Mark as done"}
                        </span>
                      </button>
                    </div>

                    {rewardNotice ? (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-[12px] bg-[#fff4d6] px-4 py-3 font-['Nunito',system-ui,sans-serif] text-[14px] font-bold text-[#8a5a00]"
                      >
                        <Award className="size-4 shrink-0" />
                        <span>{rewardNotice}</span>
                      </div>
                    ) : null}
                  </section>

                  {/* Coral Blob Callout Card */}
                  {lesson.description ? (
                    <section className="flex w-full items-center gap-4 rounded-[16px] bg-[#fff1ec] px-5 py-5 dark:border dark:border-[#ff6b4a]/25 dark:bg-[#ff6b4a]/10">
                      <svg
                        className="size-12 flex-none"
                        viewBox="0 0 48 48"
                        aria-hidden="true"
                      >
                        <ellipse cx="24" cy="27" rx="20" ry="18" fill="#ff6b4a" />
                        <ellipse cx="17" cy="24" rx="3" ry="3" fill="#1f2430" />
                        <ellipse cx="31" cy="24" rx="3" ry="3" fill="#1f2430" />
                        <path
                          d="M18 32q6 5 12 0"
                          fill="none"
                          stroke="#1f2430"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                        <span className="font-['Nunito',system-ui,sans-serif] text-[17px] font-extrabold leading-[24px] text-[#1f2430] dark:text-foreground">
                          Quick overview
                        </span>
                        <span className="font-['Nunito',system-ui,sans-serif] text-[15px] leading-[22px] text-[#4b5263] dark:text-muted-foreground">
                          {lesson.description}
                        </span>
                      </div>
                    </section>
                  ) : null}

                  {/* Video & Key Takeaways */}
                  {videoId || localVideoUrl ? (
                    <section className="grid gap-4 rounded-[16px] border border-solid border-[#e5e7eb] bg-white p-5 dark:border-border dark:bg-card xl:grid-cols-[minmax(0,1fr)_270px]">
                      <LessonVideo
                        title={lesson.title}
                        moduleTitle={lesson.module.title}
                        duration={lesson.duration}
                        videoId={videoId}
                        localVideoUrl={localVideoUrl}
                        onStartReading={() => {
                          document
                            .getElementById("lesson-content")
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                        }}
                      />
                      <KeyTakeaways takeaways={takeaways} />
                    </section>
                  ) : null}

                  {/* Interactive Diagram */}
                  <LessonDiagram slug={lesson.slug} />

                  {/* Lesson Content Card */}
                  <section
                    id="lesson-content"
                    className="scroll-mt-24 rounded-[16px] border border-solid border-[#e5e7eb] bg-white px-5 py-6 dark:border-border dark:bg-card sm:px-7 sm:py-7"
                  >
                    <div className="lesson-prose prose prose-neutral max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-headings:font-['Nunito',system-ui,sans-serif] prose-headings:font-extrabold prose-headings:text-[#1f2430] dark:prose-headings:text-foreground prose-p:text-[#1f2430] dark:prose-p:text-foreground/90 prose-a:text-[#0e7ac0] dark:prose-a:text-sky-400 prose-code:rounded prose-code:bg-[#eef2f5] prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.85em] prose-code:font-semibold prose-code:text-[#1f2430] prose-code:before:content-none prose-code:after:content-none dark:prose-code:bg-muted dark:prose-code:text-emerald-300 prose-pre:m-0 prose-pre:bg-transparent prose-pre:p-0">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeSlug, rehypeCHighlight]}
                        components={mdxComponents}
                      >
                        {readingContent}
                      </ReactMarkdown>
                    </div>
                  </section>

                  {/* Notes */}
                  <TakeNotes
                    storageKey={`os-learn-note:${user?.id ?? "guest"}:${lesson.id}`}
                  />
                </>
              ) : null}

              {!detailLoading && !detailError && !lesson ? (
                <div className="rounded-[16px] border border-dashed border-[#e5e7eb] bg-white p-10 text-center">
                  <BookOpen className="mx-auto size-6 text-[#6b7280]" />
                  <p className="mt-3 text-sm font-bold">Lesson unavailable</p>
                  <p className="mt-1 text-sm text-[#6b7280]">
                    Pick a lesson from the sidebar to get started.
                  </p>
                </div>
              ) : null}
            </main>
          </>
        )}
      </div>

      {/* Sticky Bottom Lesson Navigation Bar */}
      {!loading && lesson ? (
        <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-solid border-[#e5e7eb] bg-white dark:border-border dark:bg-card lg:left-[300px]">
          <div className="mx-auto flex h-[72px] max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-8">
            {previous ? (
              <Link
                to={`/learn/${previous.slug}`}
                className="inline-flex h-11 min-w-0 max-w-[46%] items-center gap-2 rounded-[12px] border border-solid border-[#e5e7eb] bg-white px-4 font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
              >
                <ArrowLeft className="size-4 shrink-0" />
                <span className="truncate">Previous: {previous.title}</span>
              </Link>
            ) : (
              <span />
            )}

            {next ? (
              <div className="flex flex-col items-end">
                <Link
                  to={`/learn/${next.slug}`}
                  className={cn(
                    "inline-flex h-11 min-w-0 items-center gap-2 rounded-[12px] border-b-4 border-[#3c8c02] bg-[#58cc02] px-4 font-['Nunito',system-ui,sans-serif] text-[14px] font-extrabold text-[#123000] transition-all duration-150 hover:bg-[#65dc0d] active:translate-y-[1px] active:border-b-2 sm:px-5",
                    isCompleted ? "shadow-sm" : "opacity-95",
                  )}
                >
                  <span className="max-w-[160px] truncate sm:max-w-[260px]">
                    Next: {next.title}
                  </span>
                  <ArrowRight className="size-4 shrink-0" />
                </Link>
              </div>
            ) : null}
          </div>
        </footer>
      ) : null}
    </div>
  );
}
