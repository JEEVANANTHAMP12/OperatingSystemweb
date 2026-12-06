import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Code,
  Loader2,
  Terminal,
} from "lucide-react";

import { mdxComponents } from "@/components/mdx-content";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CurriculumSidebar } from "@/src/components/learn/CurriculumSidebar";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PageTransition } from "@/src/components/ui/PageTransition";
import { LearnHero } from "@/src/components/learn/LearnHero";
import { LessonDiagram } from "@/src/components/learn/LessonDiagram";
import { KeyTakeaways, LessonVideo } from "@/src/components/learn/LessonMedia";
import { TakeNotes } from "@/src/components/learn/TakeNotes";
import { ApiError } from "@/lib/api";
import {
  getCurriculum,
  getLessonBySlug,
  getUserProgress,
  markLessonCompleted,
} from "@/lib/api-service";
import {
  getLessonDiagramKey,
  getLessonTakeaways,
  getLessonVideoId,
  withoutAsciiArt,
  withoutDiagramSection,
  withoutVideoWalkthrough,
} from "@/lib/lesson";
import { useAuth } from "@/lib/auth-context";
import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { NotFoundPage } from "@/src/pages/NotFoundPage";

type FullLesson = LessonDetail & { module: ModuleRecord };

function LessonPanelSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="rounded-2xl border border-border/70 bg-card p-5">
        <div className="h-5 w-24 rounded-full bg-muted" />
        <div className="mt-4 h-8 w-2/3 rounded-lg bg-muted" />
        <div className="mt-3 h-4 w-4/5 rounded bg-muted" />
        <div className="mt-6 aspect-video rounded-2xl bg-muted" />
        <div className="mt-5 flex justify-between">
          <div className="h-9 w-32 rounded-xl bg-muted" />
          <div className="h-9 w-32 rounded-xl bg-muted" />
        </div>
      </div>
      <div className="h-44 rounded-2xl border border-border/70 bg-card" />
    </div>
  );
}

export function LearnPage() {
  const { slug } = useParams<{ slug?: string }>();
  // Older bookmarks use the seeded "01-…" slugs; the bundled lessons use the
  // bare slug, so accept both.
  const requestedSlug = slug?.replace(/^\d+-/, "");
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { accessToken, user } = useAuth();

  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fallbackSlug, setFallbackSlug] = useState<string | null>(null);

  const [lesson, setLesson] = useState<FullLesson | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showContent, setShowContent] = useState(false);

  const previousSlugRef = useRef<string | null>(null);

  const localStorageKey = `os-learn-completed:${user?.id ?? "guest"}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getCurriculum(), getUserProgress(accessToken)]).then(
      ([curriculum, nextProgress]) => {
        if (!active) return;
        let localIds: string[] = [];
        try {
          const raw = window.localStorage.getItem(localStorageKey);
          if (raw) localIds = JSON.parse(raw) as string[];
        } catch {
          localIds = [];
        }
        const merged = [...nextProgress];
        for (const id of localIds) {
          if (!merged.some((row) => row.lesson_id === id)) {
            merged.push({
              id: `local-${id}`,
              user_id: user?.id ?? "guest",
              lesson_id: id,
              completed: true,
              completed_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });
          }
        }
        setModules(curriculum.modules);
        setLessons(curriculum.lessons);
        setError(curriculum.error);
        setProgress(merged);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [accessToken, localStorageKey, user?.id]);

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
  const percent = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  // Keep the current lesson around when the user lands on /learn (for example
  // from the main nav) and pick the next unfinished lesson the first time.
  useEffect(() => {
    if (requestedSlug) {
      setFallbackSlug(requestedSlug);
      return;
    }
    if (fallbackSlug || lessons.length === 0) return;
    const nextLesson =
      lessons.find((item) => !completedIds.has(item.id)) ?? lessons[0];
    setFallbackSlug(nextLesson.slug);
    // Give the learner a canonical, shareable URL for the lesson being shown.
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
    setShowContent(false);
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
      document.getElementById("lesson-panel")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
    previousSlugRef.current = activeSlug;
  }, [activeSlug]);

  useEffect(() => {
    if (loading || hash !== "#curriculum") return;
    const timer = window.setTimeout(() => {
      document.getElementById("curriculum")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [hash, loading]);

  if (!slugIsValid) {
    return <NotFoundPage />;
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

  const isCompleted = lesson
    ? progress.some((row) => row.lesson_id === lesson.id && row.completed)
    : false;

  const videoId = lesson ? getLessonVideoId(lesson.content) : null;
  const diagramKey = lesson ? getLessonDiagramKey(lesson.slug) : null;
  const displayContent = lesson
    ? videoId
      ? withoutVideoWalkthrough(lesson.content)
      : lesson.content
    : "";
  // The bundled lessons store diagrams as ASCII art; the rendered SVG replaces
  // the main section, and any leftover box art is removed from the prose.
  const readingContent = withoutAsciiArt(
    diagramKey ? withoutDiagramSection(displayContent) : displayContent,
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
    const optimisticRecord: ProgressRecord = {
      id: `local-${lesson.id}`,
      user_id: user?.id ?? "guest",
      lesson_id: lesson.id,
      completed: nextCompleted,
      completed_at: nextCompleted ? nowIso : null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setProgress((current) => {
      const updatedList = [
        ...current.filter((row) => row.lesson_id !== lesson.id),
        optimisticRecord,
      ];
      try {
        const completedList = updatedList
          .filter((row) => row.completed)
          .map((row) => row.lesson_id);
        window.localStorage.setItem(
          localStorageKey,
          JSON.stringify(completedList),
        );
      } catch {
        // Ignore storage quota errors
      }
      return updatedList;
    });

    if (!accessToken) {
      return;
    }

    setSaving(true);
    try {
      const updated = await markLessonCompleted(
        accessToken,
        lesson.id,
        nextCompleted,
      );
      setProgress((current) => [
        ...current.filter((row) => row.lesson_id !== lesson.id),
        updated,
      ]);
    } catch {
      // Keep optimistic local completion state when backend doesn't have local lesson IDs
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageTransition className="min-h-dvh bg-muted/15">
      <LearnHero />

      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {error ? (
          <div className="mb-6">
            <SetupNotice message={error} />
          </div>
        ) : null}

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading your curriculum...
          </div>
        ) : modules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 bg-card p-10 text-center">
            <BookOpen className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No lessons yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Run <code className="rounded bg-muted px-1 py-0.5">npm run db:seed</code>{" "}
              to load the curriculum.
            </p>
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[280px_minmax(0,1fr)_320px]">
            <aside className="hidden min-w-0 lg:sticky lg:top-20 lg:order-1 lg:block lg:max-h-[calc(100dvh-6rem)] lg:w-full lg:overflow-y-auto lg:pr-1">
              <CurriculumSidebar
                modules={modules}
                completedIds={completedIds}
                activeLessonId={lesson?.id ?? activeSummary?.id ?? null}
                activeModuleId={activeModuleId}
                percent={percent}
              />
            </aside>

            <main
              id="lesson-panel"
              className="order-1 min-w-0 scroll-mt-24 space-y-5 lg:order-2"
            >
              <div className="flex items-center justify-between lg:hidden">
                <Sheet>
                  <SheetTrigger
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "gap-2 rounded-xl",
                    )}
                  >
                    <BookOpen className="size-4" />
                    Curriculum ({percent}%)
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[320px] overflow-y-auto p-4 sm:w-[360px]">
                    <SheetTitle className="sr-only">Curriculum</SheetTitle>
                    <CurriculumSidebar
                      modules={modules}
                      completedIds={completedIds}
                      activeLessonId={lesson?.id ?? activeSummary?.id ?? null}
                      activeModuleId={activeModuleId}
                      percent={percent}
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
                  <section className="rounded-2xl border border-border/70 bg-card p-4 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.35)] sm:p-5 lg:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-full bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                            Module {Math.max(1, moduleIndex + 1)}
                          </span>
                          {isCompleted ? (
                            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                              <CheckCircle2 className="size-3.5" />
                              Completed
                            </span>
                          ) : null}
                        </div>
                        <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                          {lesson.title}
                        </h2>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                          {lesson.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-4" />
                          {lesson.duration}
                        </span>
                        <span className="h-4 w-px bg-border" />
                        <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
                          <BarChart3 className="size-4" />
                          {lesson.level}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_270px]">
                      <LessonVideo
                        title={lesson.title}
                        moduleTitle={lesson.module.title}
                        duration={lesson.duration}
                        videoId={videoId}
                        onStartReading={() => {
                          setShowContent(true);
                          window.setTimeout(() => {
                            document
                              .getElementById("lesson-content")
                              ?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                          }, 50);
                        }}
                      />
                      <KeyTakeaways takeaways={takeaways} />
                    </div>

                    {!showContent ? (
                      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {previous ? (
                          <Link
                            to={`/learn/${previous.slug}`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "lg" }),
                              "h-10 w-full gap-2 rounded-xl px-5 text-sm font-medium sm:w-auto",
                            )}
                          >
                            <ArrowLeft className="size-4 shrink-0" />
                            Previous
                          </Link>
                        ) : (
                          <span className="hidden sm:inline" />
                        )}
                        <Button
                          size="lg"
                          onClick={() => {
                            setShowContent(true);
                            window.setTimeout(() => {
                              document
                                .getElementById("lesson-content")
                                ?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                            }, 50);
                          }}
                          className="h-10 w-full gap-2 rounded-xl px-5 text-sm font-medium sm:w-auto"
                        >
                          <span className="truncate">Next: Read Lesson Content</span>
                          <ArrowRight className="size-4 shrink-0" />
                        </Button>
                      </div>
                    ) : null}
                  </section>

                  {showContent ? (
                    <>
                      <LessonDiagram slug={lesson.slug} />

                      <section
                        id="lesson-content"
                        className="scroll-mt-24 rounded-2xl border border-border/70 bg-card p-4 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.35)] sm:p-6 lg:p-8"
                      >
                        <div className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground">
                              <BookOpen className="size-4" />
                            </span>
                            <div>
                              <h3 className="text-lg font-semibold tracking-tight">
                                Lesson content
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                Read the full lesson below.
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant="outline"
                            className="w-fit gap-1 text-[10px] text-muted-foreground"
                          >
                            <Clock className="size-3" />
                            {lesson.duration} read
                          </Badge>
                        </div>

                        <div className="lesson-prose prose prose-neutral mt-6 max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-headings:font-semibold prose-a:text-foreground prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.85em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none prose-pre:bg-transparent prose-pre:p-0">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeSlug, rehypeHighlight]}
                            components={mdxComponents}
                          >
                            {readingContent}
                          </ReactMarkdown>
                        </div>

                        <div className="mt-8 flex flex-col gap-4 rounded-xl border border-border/70 bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm font-medium">
                              {isCompleted
                                ? "You have completed this lesson"
                                : "Finished reading?"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {isCompleted
                                ? "Mark it incomplete if you want to revisit it later."
                                : "Mark it complete to update your dashboard and streak."}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant={isCompleted ? "outline" : "default"}
                            onClick={handleToggleProgress}
                            disabled={saving}
                            className="gap-2"
                          >
                            {saving ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : isCompleted ? (
                              <CheckCircle2 className="size-4 text-emerald-500" />
                            ) : null}
                            {isCompleted ? "Completed" : "Mark as complete"}
                          </Button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border/50 bg-muted/20 p-4">
                          <span className="text-[11px] font-medium text-muted-foreground">
                            Want to practice?
                          </span>
                          <Link
                            to={`/challenge/lesson-${lesson.slug}`}
                            className="flex items-center gap-1 text-sm text-sky-600 hover:underline dark:text-sky-400"
                          >
                            {lesson.title.toLowerCase().includes("memory") ||
                              lesson.title.toLowerCase().includes("process") ? (
                              <Terminal className="size-3" />
                            ) : (
                              <Code className="size-3" />
                            )}
                            Try the interactive challenge
                          </Link>
                        </div>
                      </section>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                          variant="outline"
                          size="lg"
                          onClick={() => {
                            setShowContent(false);
                            document
                              .getElementById("lesson-panel")
                              ?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                          }}
                          className="h-10 w-full gap-2 rounded-xl px-5 text-sm font-medium sm:w-auto"
                        >
                          <ArrowLeft className="size-4 shrink-0" />
                          <span className="truncate">Previous: Back to Video</span>
                        </Button>

                        {next ? (
                          <Link
                            to={`/learn/${next.slug}`}
                            className={cn(
                              buttonVariants({ size: "lg" }),
                              "h-10 w-full min-w-0 gap-2 rounded-xl px-5 text-sm font-medium sm:w-auto",
                            )}
                          >
                            <span className="truncate">Next: {next.title}</span>
                            <ArrowRight className="size-4 shrink-0" />
                          </Link>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}

              {!detailLoading && !detailError && !lesson ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-card p-10 text-center">
                  <BookOpen className="mx-auto size-6 text-muted-foreground" />
                  <p className="mt-3 text-sm font-medium">Lesson unavailable</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pick a lesson from the curriculum to get started.
                  </p>
                </div>
              ) : null}
            </main>

            {!detailLoading && !detailError && lesson ? (
              <aside className="order-3 w-full min-w-0 space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto">
                <TakeNotes
                  storageKey={`os-learn-note:${user?.id ?? "guest"}:${lesson.id}`}
                />
                <div className="flex items-center justify-between gap-2">
                  {previous ? (
                    <Link
                      to={`/learn/${previous.slug}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "h-10 flex-1 gap-1.5 rounded-xl px-3 text-sm font-medium",
                      )}
                    >
                      <ArrowLeft className="size-4" />
                      Previous
                    </Link>
                  ) : (
                    <span className="flex-1" />
                  )}
                </div>
              </aside>
            ) : null}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
