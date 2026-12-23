import curriculumManifest from "../content/curriculum.json";
import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
} from "@/lib/types";

const NOW = "2026-01-01T00:00:00.000Z";

const MODULES_META: ModuleRecord[] = curriculumManifest.modules.map((mod) => ({
  ...mod,
  created_at: NOW,
  updated_at: NOW,
}));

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
    const fileSlug = fileName?.replace(/^\d+-\d+-/, "").replace(/^\d+-/, "") ?? `lesson-${idx + 1}`;
    const slug = meta.slug || fileSlug;
    const order = Number.parseInt(meta.order ?? String(idx + 1), 10) || idx + 1;
    const mod =
      MODULES_META.find(
        (m) =>
          m.slug === (meta.moduleSlug ?? meta.module) ||
          m.title.toLowerCase() === (meta.module ?? "").toLowerCase(),
      ) ?? MODULES_META[0];

    return {
      id: `lesson-${slug}`,
      module_id: mod.id,
      title: meta.title ?? slug,
      slug,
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

export function getLocalCurriculumSummary(): {
  moduleCount: number;
  lessonCount: number;
  modules: Array<{
    number: number;
    title: string;
    description: string;
    lessonCount: number;
  }>;
} {
  const lessonCounts = new Map<string, number>();
  for (const lesson of parsedLessons) {
    lessonCounts.set(
      lesson.module_id,
      (lessonCounts.get(lesson.module_id) ?? 0) + 1,
    );
  }

  return {
    moduleCount: MODULES_META.length,
    lessonCount: parsedLessons.length,
    modules: MODULES_META.map((module) => ({
      number: module.order,
      title: module.title.replace(/^Module\s+\d+:\s*/i, ""),
      description: module.description,
      lessonCount: lessonCounts.get(module.id) ?? 0,
    })),
  };
}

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
