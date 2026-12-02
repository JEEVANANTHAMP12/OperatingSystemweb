import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
} from "lucide-react";

import { mdxComponents } from "@/components/mdx-content";
import { SetupNotice } from "@/components/setup-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getCurriculum,
  getLessonBySlug,
  getUserProgress,
} from "@/lib/api-service";
import { getAuthContext } from "@/lib/auth";
import { toggleLessonProgressAction } from "../actions";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { lesson } = await getLessonBySlug(slug);

  if (!lesson) {
    return { title: "Lesson not found" };
  }

  return {
    title: lesson.title,
    description: lesson.description,
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;

  const { user, accessToken } = await getAuthContext();
  if (!user) {
    redirect(`/login?callbackUrl=/learn/${slug}`);
  }

  const [{ lesson, error }, { lessons }, progress] = await Promise.all([
    getLessonBySlug(slug),
    getCurriculum(),
    getUserProgress(accessToken),
  ]);

  if (error) {
    return (
      <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <Link
          href="/learn"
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
    notFound();
  }

  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
  const isCompleted = progress.some(
    (row) => row.lesson_id === lesson.id && row.completed,
  );

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/learn"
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
        <MDXRemote
          source={lesson.content}
          components={mdxComponents}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkGfm],
              rehypePlugins: [
                rehypeSlug,
                [
                  rehypePrettyCode,
                  {
                    theme: { dark: "github-dark", light: "github-light" },
                    keepBackground: false,
                  },
                ],
              ],
            },
          }}
        />
      </div>

      <form
        action={toggleLessonProgressAction}
        className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <input type="hidden" name="lessonId" value={lesson.id} />
        <input type="hidden" name="slug" value={lesson.slug} />
        <input
          type="hidden"
          name="completed"
          value={isCompleted ? "false" : "true"}
        />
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
        <Button type="submit" variant={isCompleted ? "outline" : "default"}>
          {isCompleted ? <CheckCircle2 className="size-4 text-emerald-500" /> : null}
          {isCompleted ? "Completed" : "Mark as complete"}
        </Button>
      </form>

      <nav className="mt-8 grid gap-3 border-t border-border/60 pt-8 sm:grid-cols-2">
        {previous ? (
          <Link
            href={`/learn/${previous.slug}`}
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
            href={`/learn/${next.slug}`}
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
