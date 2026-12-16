import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import curriculumManifest from "@/content/curriculum.json";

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

// Initial fallback modules while the bundled MDX curriculum resolves.
// `getCurriculum()` returns the canonical 10-module curriculum from bundled MDX.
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
  const firstLessonByModuleSlug = new Map(
    fallbackModules.map((item) => [item.module, item]),
  );

  const previews: PreviewModule[] = curriculumManifest.modules
    .map((module) => {
      const meta = firstLessonByModuleSlug.get(module.slug);
      if (!meta) return null;
      return {
        ...meta,
        key: module.id,
        module: module.title,
        description: module.description,
      };
    })
    .filter((module): module is PreviewModule => Boolean(module));

  if (previews.length === 0) {
    return null;
  }

  return (
    <section id="curriculum" className="border-b border-border/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          title="A clear path from foundations to kernel concepts"
          description="Browse the modules, see what each one covers, and start with its first lesson."
          action={
            <Link
              to="/register"
              className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
            >
              Create a free account
              <ArrowRight className="size-4" />
            </Link>
          }
        />

        <ol className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {previews.map((module, index) => (
            <li key={module.key} className="min-w-0">
              <Link
                to={`/learn/${module.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-border/70 bg-background p-5 transition-colors duration-200 hover:border-primary/30 hover:bg-muted/30 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    {moduleLabel(module.module)}
                  </p>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-3 min-h-12 line-clamp-2 text-base font-semibold leading-6 tracking-tight">
                  {module.title}
                </h3>
                <p className="mt-2 min-h-[4.5rem] line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {module.description}
                </p>
                <div className="mt-auto border-t border-border/60 pt-4 text-xs text-muted-foreground">
                  <p>
                    {module.lessonCount} lessons · {module.duration} · {module.level}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 font-medium text-foreground">
                    Start with first lesson
                    <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
