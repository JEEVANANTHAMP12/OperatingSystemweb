import type { ProgressRecord } from "../types/entities";
import { LessonsService } from "./lessons.service";
import { SupabaseService } from "./supabase.service";

const PROGRESS_COLUMNS =
  "id, user_id, lesson_id, completed, completed_at, created_at, updated_at";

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

    return (data ?? []) as ProgressRecord[];
  }

  async setCompleted(
    userId: string,
    accessToken: string,
    lessonId: string,
    completed: boolean,
  ): Promise<ProgressRecord> {
    await this.lessons.findOne(lessonId);

    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("progress")
      .upsert(
        {
          user_id: userId,
          lesson_id: lessonId,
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

    return data as ProgressRecord;
  }
}
