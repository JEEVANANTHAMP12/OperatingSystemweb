import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
} from "../common/types/entities";
import { INITIAL_MODULES } from "../modules/modules.data";
import { ModulesService } from "../modules/modules.service";
import type { CreateLessonDto } from "./dto/create-lesson.dto";
import type { ListLessonsQueryDto } from "./dto/list-lessons-query.dto";
import type { UpdateLessonDto } from "./dto/update-lesson.dto";

export type LessonWithModule = LessonDetail & { module: ModuleRecord };

const NOW = "2026-01-01T00:00:00.000Z";

function resolveLessonsDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "frontend/content/lessons"),
    path.resolve(process.cwd(), "../frontend/content/lessons"),
    path.resolve(__dirname, "../../../frontend/content/lessons"),
    path.resolve(__dirname, "../../../../frontend/content/lessons"),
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

@Injectable()
export class LessonsService {
  private readonly lessons: LessonDetail[] = loadInitialLessons();

  constructor(private readonly modulesService: ModulesService) {}

  async findAll(query: ListLessonsQueryDto): Promise<LessonSummary[]> {
    const moduleId =
      query.moduleId ?? (await this.resolveModuleId(query.moduleSlug));

    if (query.moduleSlug && !moduleId) {
      return [];
    }

    const filtered = moduleId
      ? this.lessons.filter((l) => l.module_id === moduleId)
      : this.lessons;

    return [...filtered]
      .sort((a, b) => a.order - b.order)
      .map(({ content: _content, ...summary }) => summary);
  }

  async findBySlug(slug: string): Promise<LessonWithModule> {
    const lesson = this.lessons.find((l) => l.slug === slug);
    if (!lesson) {
      throw new NotFoundException("Lesson not found.");
    }

    const moduleData = await this.modulesService.findOne(lesson.module_id);
    return { ...lesson, module: moduleData };
  }

  async create(dto: CreateLessonDto): Promise<LessonDetail> {
    await this.ensureModuleExists(dto.moduleId);

    const slug = dto.slug.trim();
    if (this.lessons.some((l) => l.slug === slug)) {
      throw new ConflictException("A lesson with that slug already exists.");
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

  async update(id: string, dto: UpdateLessonDto): Promise<LessonDetail> {
    const lesson = this.lessons.find((l) => l.id === id);
    if (!lesson) {
      throw new NotFoundException("Lesson not found.");
    }

    if (dto.moduleId !== undefined) {
      await this.ensureModuleExists(dto.moduleId);
      lesson.module_id = dto.moduleId;
    }

    if (dto.slug !== undefined) {
      const slug = dto.slug.trim();
      if (this.lessons.some((l) => l.slug === slug && l.id !== id)) {
        throw new ConflictException("A lesson with that slug already exists.");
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

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const index = this.lessons.findIndex((l) => l.id === id);
    if (index === -1) {
      throw new NotFoundException("Lesson not found.");
    }

    this.lessons.splice(index, 1);
    return { id, deleted: true };
  }

  private async resolveModuleId(
    moduleSlug?: string,
  ): Promise<string | undefined> {
    if (!moduleSlug) return undefined;

    const mod = await this.modulesService.findBySlug(moduleSlug);
    return mod?.id;
  }

  private async ensureModuleExists(moduleId: string): Promise<void> {
    await this.modulesService.findOne(moduleId);
  }
}
