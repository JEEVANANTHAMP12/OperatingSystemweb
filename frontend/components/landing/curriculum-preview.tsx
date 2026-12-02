import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { getCurriculum } from "@/lib/api-service";
import type { ModuleWithLessons } from "@/lib/types";

type PreviewModule = {
  key: string;
  module: string;
  title: string;
  description: string;
  duration: string;
  level: string;
  slug: string;
  lessonCount: number;
};

// Static preview used only while the API or database is unavailable. Once the
// curriculum is seeded, the live modules below come from the database.
const fallbackModules: PreviewModule[] = [
  {
    key: "foundations",
    module: "Foundations",
    title: "Introduction to Operating Systems",
    description:
      "What an operating system actually does, why the kernel exists, and how user space talks to hardware.",
    duration: "12 min",
    level: "Beginner",
    slug: "introduction-to-operating-systems",
    lessonCount: 1,
  },
  {
    key: "processes",
    module: "Processes & Scheduling",
    title: "Processes, Threads, and the Scheduler",
    description:
      "How execution contexts are represented, how context switches work, and the trade-offs between scheduling policies.",
    duration: "16 min",
    level: "Beginner",
    slug: "processes-threads-and-the-scheduler",
    lessonCount: 1,
  },
  {
    key: "memory",
    module: "Memory & Virtual Memory",
    title: "Memory Management and Paging",
    description:
      "Virtual addresses, page tables, translation lookaside buffers, and how the kernel keeps processes isolated.",
    duration: "18 min",
    level: "Intermediate",
    slug: "memory-management-and-paging",
    lessonCount: 1,
  },
  {
    key: "storage",
    module: "Storage & File Systems",
    title: "File Systems: Inodes, Directories, and Journals",
    description:
      "How files map to blocks, what an inode stores, and the durability trade-offs behind every write.",
    duration: "17 min",
    level: "Intermediate",
    slug: "file-systems-inodes-directories-and-journals",
    lessonCount: 1,
  },
  {
    key: "concurrency",
    module: "Concurrency",
    title: "Locks, Semaphores, and Deadlocks",
    description:
      "Mutual exclusion, condition variables, and how real deadlocks happen.",
    duration: "16 min",
    level: "Intermediate",
    slug: "locks-semaphores-and-deadlocks",
    lessonCount: 1,
  },
  {
    key: "networking",
    module: "Networking & Security",
    title: "The Kernel Network Stack and Isolation",
    description:
      "Sockets, packet flow, and the kernel boundaries that keep systems isolated.",
    duration: "18 min",
    level: "Advanced",
    slug: "kernel-network-stack-and-isolation",
    lessonCount: 1,
  },
];

export function CurriculumPreview() {
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getCurriculum().then(({ modules: nextModules }) => {
      if (!active) return;
      setModules(nextModules);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const previews: PreviewModule[] =
    modules.length > 0
      ? modules
          .map((module) => {
            const lesson = module.lessons[0];
            if (!lesson) return null;

            return {
              key: module.id,
              module: module.title,
              title: lesson.title,
              description: lesson.description,
              duration: lesson.duration,
              level: lesson.level,
              slug: lesson.slug,
              lessonCount: module.lessons.length,
            };
          })
          .filter((module): module is PreviewModule => Boolean(module))
      : !loaded || modules.length === 0
        ? fallbackModules
        : [];

  if (previews.length === 0) {
    return null;
  }

  return (
    <section id="curriculum" className="border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
              The curriculum
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              A path from first principles to real kernels
            </h2>
            <p className="mt-4 text-muted-foreground">
              Six focused modules. Read them in order, or jump straight to the problem
              you are debugging today.
            </p>
          </div>
          <Link
            to="/learn"
            className="inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"
          >
            Browse all lessons
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {previews.map((module, index) => {
            return (
              <Link
                key={module.key}
                to={`/learn/${module.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-border/70 bg-background p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl bg-muted font-mono text-xs font-semibold text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                        {module.module}
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold leading-snug">
                        {module.title}
                      </h3>
                    </div>
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {module.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Clock className="size-3" />
                    {module.duration}
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <Layers className="size-3" />
                    {module.level}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {module.lessonCount} lesson
                    {module.lessonCount === 1 ? "" : "s"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
