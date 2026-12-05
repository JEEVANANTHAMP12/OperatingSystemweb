import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
} from "@/lib/types";

const NOW = "2026-01-01T00:00:00.000Z";

const MODULES_META: ModuleRecord[] = [
  {
    id: "mod-01-os-foundations",
    title: "OS Foundations",
    slug: "os-foundations",
    description:
      "Bootstrapping, kernel vs user space, system calls, interrupts, and how an operating system takes control of hardware.",
    order: 1,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-02-processes-and-scheduling",
    title: "Processes & Scheduling",
    slug: "processes-and-scheduling",
    description:
      "Process control blocks, context switching, threads, and CPU scheduling algorithms from CFS to real-time.",
    order: 2,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-03-memory-management",
    title: "Memory Management",
    slug: "memory-management",
    description:
      "Virtual memory, multi-level page tables, TLBs, page faults, and physical frame allocation.",
    order: 3,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-04-storage-and-filesystems",
    title: "Storage & File Systems",
    slug: "storage-and-filesystems",
    description:
      "Block devices, inodes, directories, VFS, and crash-consistent journaling file systems.",
    order: 4,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-05-concurrency",
    title: "Concurrency & Synchronization",
    slug: "concurrency",
    description:
      "Race conditions, mutexes, spinlocks, semaphores, condition variables, and deadlock prevention.",
    order: 5,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "mod-06-networking-and-security",
    title: "Networking & Isolation",
    slug: "networking-and-security",
    description:
      "Kernel network stack, sockets, namespaces, cgroups, capabilities, and container isolation.",
    order: 6,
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
    const fileSlug =
      filePath.split("/").pop()?.replace(/^\d+-/, "").replace(/\.mdx$/, "") ??
      `lesson-${idx + 1}`;
    const order = Number.parseInt(meta.order ?? String(idx + 1), 10) || idx + 1;
    const mod =
      MODULES_META.find(
        (m) =>
          m.slug === meta.moduleSlug ||
          m.title.toLowerCase() === (meta.module ?? "").toLowerCase(),
      ) ?? MODULES_META[(order - 1) % MODULES_META.length];

    return {
      id: `lesson-${String(order).padStart(2, "0")}-${meta.slug ?? fileSlug}`,
      module_id: mod.id,
      title: meta.title ?? fileSlug,
      slug: meta.slug ?? fileSlug,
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
  .sort((a, b) => a.order - b.order);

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
