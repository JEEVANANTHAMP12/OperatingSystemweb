import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
} from "../types/entities";
import { INITIAL_MODULES } from "../data/modules.data";

const NOW = "2026-01-01T00:00:00.000Z";

function resolveLessonsDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "../frontend/content/lessons"),
    path.resolve(process.cwd(), "frontend/content/lessons"),
    path.resolve(__dirname, "../../frontend/content/lessons"),
    path.resolve(__dirname, "../../../frontend/content/lessons"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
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

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .sort();

  return files.map((file, index) => {
    const slug = file.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(dir, file), "utf8");
    const { meta, body } = parseFrontmatter(raw);
    const order = Number(meta.order) || index + 1;
    const mod =
      INITIAL_MODULES.find((m) => m.order === order) ?? INITIAL_MODULES[0];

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
  });
}

export class LessonsService {
  private readonly lessons: LessonDetail[] = loadInitialLessons();

  findAll(moduleId?: string): LessonSummary[] {
    const filtered = moduleId
      ? this.lessons.filter((l) => l.module_id === moduleId)
      : this.lessons;

    return [...filtered]
      .sort((a, b) => a.order - b.order)
      .map(({ content: _content, ...summary }) => summary);
  }

  findOne(id: string): LessonDetail {
    const lesson = this.lessons.find((l) => l.id === id);
    if (!lesson) {
      throw new Error("Lesson not found.");
    }
    return lesson;
  }

  findBySlug(slug: string): LessonDetail & { module: ModuleRecord } {
    const lesson = this.lessons.find((l) => l.slug === slug);
    if (!lesson) {
      throw new Error("Lesson not found.");
    }

    const mod = INITIAL_MODULES.find((m) => m.id === lesson.module_id);
    if (!mod) {
      throw new Error("Module not found.");
    }

    return { ...lesson, module: mod };
  }

  create(dto: {
    moduleId: string;
    title: string;
    slug: string;
    content: string;
    description?: string;
    duration?: string;
    level?: string;
    order?: number;
  }): LessonDetail {
    const slug = dto.slug.trim();
    if (this.lessons.some((l) => l.slug === slug)) {
      throw new Error("A lesson with that slug already exists.");
    }

    const now = new Date().toISOString();
    const created: LessonDetail = {
      id: randomUUID(),
      module_id: dto.moduleId,
      title: dto.title.trim(),
      slug,
      content: dto.content,
      description: dto.description?.trim() ?? "",
      duration: dto.duration?.trim() || "10 min",
      level: dto.level?.trim() || "Beginner",
      order: dto.order ?? 0,
      created_at: now,
      updated_at: now,
    };

    this.lessons.push(created);
    return created;
  }

  update(
    id: string,
    dto: {
      moduleId?: string;
      title?: string;
      slug?: string;
      content?: string;
      description?: string;
      duration?: string;
      level?: string;
      order?: number;
    },
  ): LessonDetail {
    const lesson = this.lessons.find((l) => l.id === id);
    if (!lesson) {
      throw new Error("Lesson not found.");
    }

    if (dto.slug !== undefined) {
      const slug = dto.slug.trim();
      if (this.lessons.some((l) => l.slug === slug && l.id !== id)) {
        throw new Error("A lesson with that slug already exists.");
      }
      lesson.slug = slug;
    }

    if (dto.title !== undefined) lesson.title = dto.title.trim();
    if (dto.content !== undefined) lesson.content = dto.content;
    if (dto.description !== undefined) {
      lesson.description = dto.description.trim();
    }
    if (dto.duration !== undefined) lesson.duration = dto.duration.trim();
    if (dto.level !== undefined) lesson.level = dto.level.trim();
    if (dto.order !== undefined) lesson.order = dto.order;

    lesson.updated_at = new Date().toISOString();
    return lesson;
  }

  remove(id: string): { id: string; deleted: true } {
    const index = this.lessons.findIndex((l) => l.id === id);
    if (index === -1) {
      throw new Error("Lesson not found.");
    }

    this.lessons.splice(index, 1);
    return { id, deleted: true };
  }
}
