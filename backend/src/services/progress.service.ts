import type { ProgressRecord } from "../types/entities";
import { InMemoryCacheStore, type CacheStore } from "./cache.service";
import { LessonsService } from "./lessons.service";
import { SupabaseService } from "./supabase.service";

const CURRICULUM_CACHE_TTL_MS = 5 * 60_000;

const PROGRESS_COLUMNS =
  "id, user_id, lesson_id, completed, completed_at, created_at, updated_at";

const CODE_LESSON_PREFIX = "lesson-";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ProgressService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly lessons: LessonsService,
    private readonly cache: CacheStore = new InMemoryCacheStore(128),
  ) {}

  async list(
    userId: string,
    accessToken: string,
  ): Promise<ProgressRecord[]> {
    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("progress")
      .select(PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .order("completed_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    // Progress is stored against the seeded lesson UUID; the app identifies
    // lessons with their code id (`lesson-<slug>`), so translate on the way out.
    const codeIds = await this.codeLessonIdMap(accessToken);
    return ((data ?? []) as ProgressRecord[]).map((row) => {
      const codeId = codeIds.get(row.lesson_id);
      if (!codeId) {
        throw new Error(
          `Unable to map database lesson "${row.lesson_id}" to curriculum.`,
        );
      }
      return {
        ...row,
        lesson_id: codeId,
      };
    });
  }

  async setCompleted(
    userId: string,
    accessToken: string,
    lessonIdOrSlug: string,
    completed: boolean,
  ): Promise<{ record: ProgressRecord; dbLessonId: string; lessonTitle: string }> {
    const isUuid = UUID_RE.test(lessonIdOrSlug);
    const localLesson = isUuid ? null : this.lessons.findOne(lessonIdOrSlug);
    const canonicalCodeId = localLesson
      ? localLesson.id
      : lessonIdOrSlug.startsWith(CODE_LESSON_PREFIX)
        ? lessonIdOrSlug
        : lessonIdOrSlug;

    const dbLessonId = await this.resolveDbLessonId(
      accessToken,
      lessonIdOrSlug,
      localLesson?.slug ?? lessonIdOrSlug.replace(/^lesson-/, ""),
    );

    const writer = this.supabase.isAdminConfigured
      ? this.supabase.getAdminClient()
      : this.supabase.getUserClient(accessToken);
    const { data, error } = await writer
      .from("progress")
      .upsert(
        {
          user_id: userId,
          lesson_id: dbLessonId,
          completed,
          completed_at: completed ? new Date().toISOString() : null,
        },
        { onConflict: "user_id,lesson_id" },
      )
      .select(PROGRESS_COLUMNS)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const row = data as ProgressRecord;
    return {
      record: { ...row, lesson_id: isUuid ? row.lesson_id : canonicalCodeId },
      dbLessonId,
      lessonTitle:
        localLesson?.title ??
        lessonIdOrSlug.replace(/^lesson-/, "").replace(/-/g, " "),
    };
  }

  /** Map a code lesson id (`lesson-<slug>`) or bare slug to the seeded lessons row UUID. */
  private async resolveDbLessonId(
    accessToken: string,
    lessonIdOrSlug: string,
    lessonSlug: string,
  ): Promise<string> {
    const reader = this.supabase.isAdminConfigured
      ? this.supabase.getAdminClient()
      : this.supabase.getUserClient(accessToken);

    if (UUID_RE.test(lessonIdOrSlug)) {
      const { data, error } = await reader
        .from("lessons")
        .select("id")
        .eq("id", lessonIdOrSlug)
        .maybeSingle();

      if (error) {
        throw new Error(error.message);
      }
      if (!data) {
        throw new Error("Lesson not found.");
      }
      return (data as { id: string }).id;
    }

    const { data, error } = await reader
      .from("lessons")
      .select("id, slug")
      .eq("slug", lessonSlug)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) {
      throw new Error(
        "This lesson is not available in the database. Run `npm run db:seed`.",
      );
    }

    return (data as { id: string; slug: string }).id;
  }

  /** Map seeded lesson UUIDs back to code lesson ids (`lesson-<slug>`). */
  private async codeLessonIdMap(
    accessToken: string,
  ): Promise<Map<string, string>> {
    return this.cache.getOrSet(
      "progress:lesson-id-map",
      CURRICULUM_CACHE_TTL_MS,
      async () => {
        const map = new Map<string, string>();
        const codeIdBySlug = new Map<string, string>();
        for (const lesson of this.lessons.findAll()) {
          codeIdBySlug.set(lesson.slug, lesson.id);
        }

        const reader = this.supabase.isAdminConfigured
          ? this.supabase.getAdminClient()
          : this.supabase.getUserClient(accessToken);

        const { data, error } = await reader
          .from("lessons")
          .select("id, slug")
          .limit(10_000);

        if (error) {
          throw new Error(error.message);
        }

        for (const row of (data ?? []) as { id: string; slug: string }[]) {
          map.set(
            row.id,
            codeIdBySlug.get(row.slug) ?? `${CODE_LESSON_PREFIX}${row.slug}`,
          );
        }

        return map;
      },
    );
  }
}
