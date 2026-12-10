import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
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
    key: "introduction-to-operating-systems",
    module: "introduction-to-operating-systems",
    title: "1.1 What is an Operating System?",
    description:
      "Definition of an OS, its core goals, computer system structure, and real-world examples.",
    duration: "12 min",
    level: "Beginner",
    slug: "what-is-an-operating-system",
    lessonCount: 5,
  },
  {
    key: "processes-and-threads",
    module: "processes-and-threads",
    title: "2.1 Process Concept",
    description:
      "What a process is, process vs program, PCB, and the 5-state process lifecycle.",
    duration: "14 min",
    level: "Beginner",
    slug: "process-concept",
    lessonCount: 4,
  },
  {
    key: "cpu-scheduling",
    module: "cpu-scheduling",
    title: "3.1 Introduction to CPU Scheduling",
    description:
      "Why scheduling is needed, CPU-I/O burst cycles, and preemptive vs non-preemptive scheduling.",
    duration: "12 min",
    level: "Beginner",
    slug: "intro-to-cpu-scheduling",
    lessonCount: 4,
  },
  {
    key: "process-synchronization",
    module: "process-synchronization",
    title: "4.1 Race Conditions & Critical Section",
    description:
      "Race conditions, the critical section problem, and the 3 requirements for a valid solution.",
    duration: "14 min",
    level: "Intermediate",
    slug: "race-conditions-and-critical-section",
    lessonCount: 4,
  },
  {
    key: "deadlocks",
    module: "deadlocks",
    title: "5.1 Deadlock Characterization",
    description: "The four Coffman conditions required for a deadlock to occur.",
    duration: "12 min",
    level: "Intermediate",
    slug: "deadlock-characterization",
    lessonCount: 4,
  },
  {
    key: "memory-management",
    module: "memory-management",
    title: "6.1 Introduction to Memory Management",
    description:
      "Logical vs physical addresses, memory hierarchy, and address binding.",
    duration: "14 min",
    level: "Beginner",
    slug: "intro-to-memory-management",
    lessonCount: 4,
  },
  {
    key: "virtual-memory",
    module: "virtual-memory",
    title: "7.1 Introduction to Virtual Memory",
    description: "Virtual memory, demand paging, and how page faults work.",
    duration: "14 min",
    level: "Beginner",
    slug: "intro-to-virtual-memory",
    lessonCount: 4,
  },
  {
    key: "file-systems",
    module: "file-systems",
    title: "8.1 File Concepts",
    description: "File attributes, operations, types, and structure.",
    duration: "12 min",
    level: "Beginner",
    slug: "file-concepts",
    lessonCount: 5,
  },
  {
    key: "disk-management-and-io",
    module: "disk-management-and-io",
    title: "9.1 Disk Structure",
    description: "Magnetic disks, SSDs, and disk attachment.",
    duration: "12 min",
    level: "Beginner",
    slug: "disk-structure",
    lessonCount: 3,
  },
  {
    key: "security-and-protection",
    module: "security-and-protection",
    title: "10.1 Protection",
    description:
      "Goals of protection, protection domains, access matrix, and ACLs.",
    duration: "12 min",
    level: "Beginner",
    slug: "protection",
    lessonCount: 2,
  },
];

/** Turns database module names such as `cpu-scheduling` into readable labels. */
function moduleLabel(value: string) {
  const smallWords = new Set(["and", "or", "to", "of", "the", "in", "for"]);

  return value
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (lower === "and") return "&";
      if (lower === "cpu") return "CPU";
      if (lower === "io") return "I/O";
      if (lower === "os") return "OS";
      if (index > 0 && smallWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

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
      : !loaded
        ? fallbackModules
        : [];

  if (previews.length === 0) {
    return null;
  }

  return (
    <section id="curriculum" className="border-b border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="the curriculum"
          title="A path from first principles to real kernels"
          description="From foundations to kernel internals. Read it in order, or jump straight to the problem you are debugging today."
          accent="text-emerald-600 dark:text-emerald-400"
          action={
            <Link
              to="/curriculum"
              className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
            >
              Browse all lessons
              <ArrowRight className="size-4" />
            </Link>
          }
        />

        <div className="mt-12 overflow-hidden rounded-2xl border border-border/70 bg-background">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:px-6">
            <span>Curriculum index</span>
            <span>{previews.length} modules</span>
          </div>

          <ol className="divide-y divide-border/60">
            {previews.map((module, index) => (
              <li key={module.key}>
                <Link
                  to={`/learn/${module.slug}`}
                  className="group flex flex-col gap-3 px-5 py-5 transition-colors duration-200 hover:bg-muted/30 sm:grid sm:grid-cols-[2rem_1fr_auto] sm:items-center sm:gap-6 sm:px-6"
                >
                  <span className="hidden font-mono text-[11px] tabular-nums text-muted-foreground/70 sm:block">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {moduleLabel(module.module)}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold tracking-tight sm:text-[15px]">
                      {module.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {module.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-muted-foreground sm:flex-col sm:items-end sm:gap-1">
                    <span>{module.duration}</span>
                    <span className="hidden sm:inline">{module.level}</span>
                    <span>
                      {module.lessonCount} lesson
                      {module.lessonCount === 1 ? "" : "s"}
                    </span>
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground sm:mt-1" />
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
