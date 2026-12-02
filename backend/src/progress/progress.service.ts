import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";

import type { ProgressRecord } from "../common/types/entities";
import { SupabaseService } from "../supabase/supabase.service";

const PROGRESS_COLUMNS =
  "id, user_id, lesson_id, completed, completed_at, created_at, updated_at";

@Injectable()
export class ProgressService {
  constructor(private readonly supabase: SupabaseService) {}

  async list(userId: string, accessToken: string): Promise<ProgressRecord[]> {
    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("progress")
      .select(PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .order("completed_at", { ascending: false });

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return (data ?? []) as ProgressRecord[];
  }

  async setCompleted(
    userId: string,
    accessToken: string,
    lessonId: string,
    completed: boolean,
  ): Promise<ProgressRecord> {
    await this.ensureLessonExists(lessonId);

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
      throw new InternalServerErrorException(error.message);
    }

    return data as ProgressRecord;
  }

  private async ensureLessonExists(lessonId: string): Promise<void> {
    const client = this.supabase.getPublicClient();
    const { data, error } = await client
      .from("lessons")
      .select("id")
      .eq("id", lessonId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Lesson not found.");
    }
  }
}
