import type { ProgressRecord } from "../types/entities";
import { LessonsService } from "./lessons.service";
import { SupabaseService } from "./supabase.service";

const PROGRESS_COLUMNS =
  "id, user_id, lesson_id, completed, completed_at, created_at, updated_at";

const CODE_LESSON_PREFIX = "lesson-";

export class ProgressService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly lessons: LessonsService,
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
    const codeIds = await this.codeLessonIdMap();
    return ((data ?? []) as ProgressRecord[]).map((row) => ({
      ...row,
      lesson_id: codeIds.get(row.lesson_id) ?? row.lesson_id,
    }));
  }

  async setCompleted(
    userId: string,
    accessToken: string,
    lessonId: string,
    completed: boolean,
  ): Promise<ProgressRecord> {
    await this.lessons.findOne(lessonId);

    const dbLessonId = await this.resolveDbLessonId(lessonId);

    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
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
    return { ...row, lesson_id: lessonId };
  }

  /** Map a code lesson id (`lesson-<slug>`) to the seeded lessons row UUID. */
  private async resolveDbLessonId(lessonId: string): Promise<string> {
    if (!lessonId.startsWith(CODE_LESSON_PREFIX)) return lessonId;

    if (!this.supabase.isAdminConfigured) {
      throw new Error(
        "Progress writes require the service role key to resolve lesson ids.",
      );
    }

    const slug = lessonId.slice(CODE_LESSON_PREFIX.length);
    const candidates = [slug, slug.replace(/^\d+-/, "")];
    const { data, error } = await this.supabase
      .getAdminClient()
      .from("lessons")
      .select("id, slug")
      .in("slug", candidates);

    if (error || !data || data.length === 0) {
      throw new Error(
        "This lesson is not available in the database. Run `npm run db:seed`.",
      );
    }

    const resolution =
      (data as { id: string; slug: string }[]).find(
        (row) => row.slug === slug,
      ) ?? (data as { id: string; slug: string }[])[0];

    return resolution.id;
  }

  /** Map seeded lesson UUIDs back to code lesson ids (`lesson-<slug>`). */
  private async codeLessonIdMap(): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (!this.supabase.isAdminConfigured) return map;

    // Code lessons keep the numeric filename prefix (`lesson-01-foo`), while
    // the seed strips it (`foo`), so key the lookup on the stripped slug.
    const codeIdBySlug = new Map<string, string>();
    for (const lesson of this.lessons.findAll()) {
      codeIdBySlug.set(lesson.slug.replace(/^\d+-/, ""), lesson.id);
      codeIdBySlug.set(lesson.slug, lesson.id);
    }

    try {
      const { data, error } = await this.supabase
        .getAdminClient()
        .from("lessons")
        .select("id, slug")
        .limit(10_000);

      if (error) return map;

      for (const row of (data ?? []) as { id: string; slug: string }[]) {
        map.set(row.id, codeIdBySlug.get(row.slug) ?? `${CODE_LESSON_PREFIX}${row.slug}`);
      }
    } catch {
      // Fall back to raw ids; the dashboard will simply show fewer matches.
    }

    return map;
  }
}
