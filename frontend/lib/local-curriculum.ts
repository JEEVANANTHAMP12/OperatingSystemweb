import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
} from "@/lib/types";

const NOW = "2026-01-01T00:00:00.000Z";

const MODULES_META: ModuleRecord[] = [
  {
    id: "mod-01-introduction-to-os",
    title: "Module 1: Introduction to Operating Systems",
    slug: "introduction-to-operating-systems",
    description:
      "What an operating system is, its core functions, types of OS, kernel architectures, and how system calls bridge user programs and hardware.",
    order: 1,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-02-processes-and-threads",
    title: "Module 2: Processes and Threads",
    slug: "processes-and-threads",
    description:
      "Process concepts, PCBs, state transitions, context switching, multithreading models, and Inter-Process Communication (IPC).",
    order: 2,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-03-cpu-scheduling",
    title: "Module 3: CPU Scheduling",
    slug: "cpu-scheduling",
    description:
      "Scheduling criteria, preemptive vs non-preemptive scheduling, FCFS, SJF, SRTF, Priority, Round Robin, and multilevel queues.",
    order: 3,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-04-process-synchronization",
    title: "Module 4: Process Synchronization",
    slug: "process-synchronization",
    description:
      "Race conditions, critical section problem, mutexes, semaphores, monitors, and classic synchronization problems.",
    order: 4,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-05-deadlocks",
    title: "Module 5: Deadlocks",
    slug: "deadlocks",
    description:
      "Deadlock characterization, prevention, avoidance, Banker's Algorithm, and deadlock detection & recovery.",
    order: 5,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-06-memory-management",
    title: "Module 6: Memory Management",
    slug: "memory-management",
    description:
      "Logical vs physical addresses, contiguous allocation, paging, TLBs, multi-level page tables, and segmentation.",
    order: 6,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-07-virtual-memory",
    title: "Module 7: Virtual Memory",
    slug: "virtual-memory",
    description:
      "Demand paging, page faults, page replacement algorithms (FIFO, Optimal, LRU, Clock), frame allocation, and thrashing.",
    order: 7,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-08-file-systems",
    title: "Module 8: File Systems",
    slug: "file-systems",
    description:
      "File concepts, directory structures, allocation methods, free space management, VFS, inodes, and journaling.",
    order: 8,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-09-disk-management-and-io",
    title: "Module 9: Disk Management & I/O",
    slug: "disk-management-and-io",
    description:
      "Magnetic disks vs SSDs, disk scheduling algorithms (FCFS, SSTF, SCAN, C-SCAN, LOOK), I/O subsystems, and DMA.",
    order: 9,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-10-security-and-protection",
    title: "Module 10: Security & Protection",
    slug: "security-and-protection",
    description:
      "Protection domains, access matrices, ACLs, CIA triad, program/system threats, authentication, firewalls, and cryptography.",
    order: 10,
    created_at: NOW,
    updated_at: NOW,
  },
];

const rawLessons = import.meta.glob("../content/lessons/*.mdx", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw.trim() };

  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return { meta, body: match[2].trim() };
}

const parsedLessons: Array<LessonDetail & { module: ModuleRecord }> = Object.entries(
  rawLessons,
)
  .map(([filePath, raw], idx) => {
    const { meta, body } = parseFrontmatter(raw);
    const fileName = filePath.split("/").pop()?.replace(/\.mdx$/, "");
    const lessonSlug = fileName?.replace(/^\d+-/, "") ?? `lesson-${idx + 1}`;
    const lessonId = fileName ?? `lesson-${idx + 1}`;
    const order = Number.parseInt(meta.order ?? String(idx + 1), 10) || idx + 1;
    const mod =
      MODULES_META.find(
        (m) =>
          m.slug === (meta.moduleSlug ?? meta.module) ||
          m.title.toLowerCase() === (meta.module ?? "").toLowerCase(),
      ) ?? MODULES_META[(order - 1) % MODULES_META.length];

    return {
      id: `lesson-${lessonId}`,
      module_id: mod.id,
      title: meta.title ?? lessonSlug,
      slug: meta.slug ?? lessonSlug,
      description: meta.description ?? "",
      content: body,
      duration: meta.duration ?? "15 min",
      level: meta.level ?? "Beginner",
      order,
      created_at: NOW,
      updated_at: NOW,
      module: mod,
    };
  })
  .sort((a, b) => a.module.order - b.module.order || a.order - b.order);

export function getLocalCurriculum(): {
  modules: ModuleWithLessons[];
  lessons: LessonSummary[];
} {
  const lessons: LessonSummary[] = parsedLessons.map((lesson) => {
    const { content, module, ...summary } = lesson;
    void content;
    void module;
    return summary;
  });
  const modules: ModuleWithLessons[] = MODULES_META.map((mod) => ({
    ...mod,
    lessons: lessons.filter((l) => l.module_id === mod.id),
  }));

  return { modules, lessons };
}

export function getLocalLessonBySlug(
  slug: string,
): (LessonDetail & { module: ModuleRecord }) | null {
  return parsedLessons.find((l) => l.slug === slug) ?? null;
}
