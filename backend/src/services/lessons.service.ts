import * as fs from "node:fs";
import * as path from "node:path";

import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
} from "../types/entities";
import { resolveFrontendContentDir } from "../data/curriculum-loader";
import { INITIAL_MODULES } from "../data/modules.data";

const NOW = "2026-01-01T00:00:00.000Z";

function resolveLessonsDir(): string | null {
  const contentDir = resolveFrontendContentDir();
  if (!contentDir) return null;
  const lessonsDir = path.join(contentDir, "lessons");
  return fs.existsSync(lessonsDir) ? lessonsDir : null;
}

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line
      .slice(colonIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return { meta, body: match[2].trim() };
}

function loadInitialLessons(): LessonDetail[] {
  const dir = resolveLessonsDir();
  if (!dir) return [];

  const moduleBySlug = new Map(INITIAL_MODULES.map((m) => [m.slug, m]));
  const moduleOrderById = new Map(INITIAL_MODULES.map((m) => [m.id, m.order]));

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .sort();

  return files
    .map((file, index) => {
      const fileSlug = file
        .replace(/^\d+-\d+-/, "")
        .replace(/^\d+-/, "")
        .replace(/\.mdx$/, "");
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const { meta, body } = parseFrontmatter(raw);
      const slug = meta.slug || fileSlug;
      const order = Number(meta.order) || index + 1;
      const moduleKey = meta.moduleSlug ?? meta.module ?? "";
      const mod =
        moduleBySlug.get(moduleKey) ??
        INITIAL_MODULES.find(
          (m) => m.title.toLowerCase() === moduleKey.toLowerCase(),
        ) ??
        INITIAL_MODULES[0];

      return {
        id: `lesson-${slug}`,
        module_id: mod.id,
        title: meta.title || slug,
        slug,
        description: meta.description || "",
        duration: meta.duration || "10 min",
        level: meta.level || "Beginner",
        order,
        content: body,
        created_at: NOW,
        updated_at: NOW,
      };
    })
    .sort((a, b) => {
      const modDiff =
        (moduleOrderById.get(a.module_id) ?? 0) -
        (moduleOrderById.get(b.module_id) ?? 0);
      return modDiff !== 0 ? modDiff : a.order - b.order;
    });
}

export class LessonsService {
  private readonly lessons: LessonDetail[] = loadInitialLessons();

  findAll(moduleIdOrSlug?: string): LessonSummary[] {
    let resolvedModuleId = moduleIdOrSlug;
    if (moduleIdOrSlug) {
      const mod = INITIAL_MODULES.find(
        (m) => m.id === moduleIdOrSlug || m.slug === moduleIdOrSlug,
      );
      if (mod) {
        resolvedModuleId = mod.id;
      }
    }

    const filtered = resolvedModuleId
      ? this.lessons.filter((l) => l.module_id === resolvedModuleId)
      : this.lessons;

    return filtered.map(({ content: _content, ...summary }) => summary);
  }

  findOne(idOrSlug: string): LessonDetail {
    const lesson = this.lessons.find(
      (l) => l.id === idOrSlug || l.slug === idOrSlug,
    );
    if (!lesson) {
      throw new Error("Lesson not found.");
    }
    return lesson;
  }

  findBySlug(slug: string): LessonDetail & { module: ModuleRecord } {
    const lesson = this.lessons.find(
      (l) => l.slug === slug || l.id === slug,
    );
    if (!lesson) {
      throw new Error("Lesson not found.");
    }

    const mod = INITIAL_MODULES.find((m) => m.id === lesson.module_id);
    if (!mod) {
      throw new Error("Module not found.");
    }

    return { ...lesson, module: mod };
  }
}
