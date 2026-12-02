import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";

import type {
  LessonDetail,
  LessonSummary,
  ModuleRecord,
} from "../common/types/entities";
import { SupabaseService } from "../supabase/supabase.service";
import type { CreateLessonDto } from "./dto/create-lesson.dto";
import type { ListLessonsQueryDto } from "./dto/list-lessons-query.dto";
import type { UpdateLessonDto } from "./dto/update-lesson.dto";

const LESSON_COLUMNS =
  "id, module_id, title, slug, description, duration, level, order, created_at, updated_at";

export type LessonWithModule = LessonDetail & { module: ModuleRecord };

@Injectable()
export class LessonsService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll(query: ListLessonsQueryDto): Promise<LessonSummary[]> {
    const client = this.supabase.getPublicClient();
    const moduleId = query.moduleId ?? (await this.resolveModuleId(query.moduleSlug));

    // A module slug that matches nothing should return no lessons rather than
    // silently falling back to the whole catalog.
    if (query.moduleSlug && !moduleId) {
      return [];
    }

    let request = client.from("lessons").select(LESSON_COLUMNS);
    if (moduleId) request = request.eq("module_id", moduleId);

    const { data, error } = await request.order("order", { ascending: true });

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return (data ?? []) as LessonSummary[];
  }

  async findBySlug(slug: string): Promise<LessonWithModule> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("lessons")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Lesson not found.");
    }

    const lesson = data as LessonDetail;
    const { data: moduleData, error: moduleError } = await client
      .from("modules")
      .select("*")
      .eq("id", lesson.module_id)
      .maybeSingle();

    if (moduleError) {
      throw new InternalServerErrorException(moduleError.message);
    }
    if (!moduleData) {
      throw new NotFoundException("Lesson module not found.");
    }

    return { ...lesson, module: moduleData as ModuleRecord };
  }

  async create(dto: CreateLessonDto): Promise<LessonDetail> {
    await this.ensureModuleExists(dto.moduleId);

    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("lessons")
      .insert({
        module_id: dto.moduleId,
        title: dto.title.trim(),
        slug: dto.slug.trim(),
        content: dto.content,
        description: dto.description?.trim() ?? "",
        duration: dto.duration?.trim() || "10 min",
        level: dto.level?.trim() || "Beginner",
        order: dto.order ?? 0,
      })
      .select("*")
      .single();

    if (error) {
      this.throwWriteError(error);
    }

    return data as LessonDetail;
  }

  async update(id: string, dto: UpdateLessonDto): Promise<LessonDetail> {
    if (dto.moduleId !== undefined) {
      await this.ensureModuleExists(dto.moduleId);
    }

    const updates: Record<string, string | number> = {};

    if (dto.moduleId !== undefined) updates.module_id = dto.moduleId;
    if (dto.title !== undefined) updates.title = dto.title.trim();
    if (dto.slug !== undefined) updates.slug = dto.slug.trim();
    if (dto.content !== undefined) updates.content = dto.content;
    if (dto.description !== undefined) {
      updates.description = dto.description.trim();
    }
    if (dto.duration !== undefined) updates.duration = dto.duration.trim();
    if (dto.level !== undefined) updates.level = dto.level.trim();
    if (dto.order !== undefined) updates.order = dto.order;

    if (Object.keys(updates).length === 0) {
      return this.findById(id);
    }

    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("lessons")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      this.throwWriteError(error);
    }
    if (!data) {
      throw new NotFoundException("Lesson not found.");
    }

    return data as LessonDetail;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from("lessons")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Lesson not found.");
    }

    return { id, deleted: true };
  }

  private async findById(id: string): Promise<LessonDetail> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("lessons")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Lesson not found.");
    }

    return data as LessonDetail;
  }

  private async resolveModuleId(moduleSlug?: string): Promise<string | undefined> {
    if (!moduleSlug) return undefined;

    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("modules")
      .select("id")
      .eq("slug", moduleSlug)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return data?.id as string | undefined;
  }

  private async ensureModuleExists(moduleId: string): Promise<void> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("modules")
      .select("id")
      .eq("id", moduleId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Module not found.");
    }
  }

  private throwWriteError(error: { code?: string; message: string }): never {
    if (error.code === "23505") {
      throw new ConflictException("A lesson with that slug already exists.");
    }

    throw new InternalServerErrorException(error.message);
  }
}
