import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
} from "lucide-react";

import { mdxComponents } from "@/components/mdx-content";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  getCurriculum,
  getLessonBySlug,
  getUserProgress,
  markLessonCompleted,
} from "@/lib/api-service";
import { Terminal, Code } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ProgressRecord,
} from "@/lib/types";
import { NotFoundPage } from "@/src/pages/NotFoundPage";

export function LessonPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { accessToken } = useAuth();

  const [lesson, setLesson] = useState<(LessonDetail & { module: ModuleRecord }) | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    window.scrollTo({ top: 0 });

    Promise.all([
      getLessonBySlug(slug),
      getCurriculum(),
      getUserProgress(accessToken),
    ]).then(([lessonRes, curriculumRes, progressRes]) => {
      if (!active) return;
      setLesson(lessonRes.lesson);
      setError(lessonRes.error);
      setLessons(curriculumRes.lessons);
      setProgress(progressRes);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug, accessToken]);

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-16 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <Loader2 className="size-4 animate-spin" />
        Loading lesson...
      </div>
    );
  }

  if (error) {
    return (
      <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          All lessons
        </Link>
        <div className="mt-8">
          <SetupNotice message={error} />
        </div>
      </article>
    );
  }

  if (!lesson) {
    return <NotFoundPage />;
  }

  const currentLesson = lesson;
  const index = lessons.findIndex((item) => item.id === currentLesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
  const isCompleted = progress.some(
    (row) => row.lesson_id === currentLesson.id && row.completed,
  );

  async function handleToggleProgress() {
    if (!accessToken) {
      navigate(`/login?callbackUrl=${encodeURIComponent(`/learn/${currentLesson.slug}`)}`);
      return;
    }

    setSaving(true);
    try {
      const updated = await markLessonCompleted(
        accessToken,
        currentLesson.id,
        !isCompleted,
      );
      setProgress((prev) => {
        const filtered = prev.filter((row) => row.lesson_id !== currentLesson.id);
        return [...filtered, updated];
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate(
          `/login?callbackUrl=${encodeURIComponent(`/learn/${currentLesson.slug}`)}`,
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="animate-os-fade-up mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        to="/learn"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        All lessons
      </Link>

      <header className="mt-6 border-b border-border/60 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-600 dark:text-sky-400">
          {lesson.module.title}
        </p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {lesson.title}
        </h1>
        <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
          {lesson.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1 text-[10px]">
            <Clock className="size-3" />
            {lesson.duration}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[10px]">
            <Layers className="size-3" />
            {lesson.level}
          </Badge>
          <Badge variant="outline" className="text-[10px]">
            Lesson {index >= 0 ? index + 1 : lesson.order}
            {lessons.length > 0 ? ` of ${lessons.length}` : ""}
          </Badge>
        </div>
      </header>

      <div className="lesson-prose prose prose-neutral mt-10 max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-headings:font-semibold prose-a:text-foreground prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.85em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none prose-pre:bg-transparent prose-pre:p-0">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSlug, rehypeHighlight]}
          components={mdxComponents}
        >
          {lesson.content}
        </ReactMarkdown>
      </div>

      <div className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">
            {isCompleted ? "You have completed this lesson" : "Finished reading?"}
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
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : isCompleted ? (
            <CheckCircle2 className="size-4 text-emerald-500" />
          ) : null}
          {isCompleted ? "Completed" : "Mark as complete"}
        </Button>
      </div>

      <div className="mt-8 flex items-center gap-2 p-4 rounded-xl border border-border/50 bg-muted/30">
        <span className="text-[10px] font-medium text-muted-foreground">
          Want to practice?
        </span>
        <Link
          to={`/challenge/lesson-${currentLesson.slug}`}
          className="text-sm text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
        >
          {currentLesson.title.includes("memory") || currentLesson.title.includes("process") ? (
            <Terminal className="size-3" />
          ) : (
            <Code className="size-3" />
          )}
          Try the interactive challenge
        </Link>
      </div>

      <nav className="mt-8 grid gap-3 border-t border-border/60 pt-8 sm:grid-cols-2">
        {previous ? (
          <Link
            to={`/learn/${previous.slug}`}
            className="group rounded-xl border border-border/70 p-4 transition-colors hover:bg-muted/50"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              <ArrowLeft className="size-3" />
              Previous
            </span>
            <span className="mt-1.5 block text-sm font-medium group-hover:underline">
              {previous.title}
            </span>
          </Link>
        ) : (
          <div className="hidden sm:block" />
        )}

        {next ? (
          <Link
            to={`/learn/${next.slug}`}
            className="group rounded-xl border border-border/70 p-4 text-right transition-colors hover:bg-muted/50 sm:col-start-2"
          >
            <span className="flex items-center justify-end gap-1.5 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              Next
              <ArrowRight className="size-3" />
            </span>
            <span className="mt-1.5 block text-sm font-medium group-hover:underline">
              {next.title}
            </span>
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
