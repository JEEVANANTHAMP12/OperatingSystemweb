import { randomUUID } from "node:crypto";
import type {
  ChallengeRecord,
  UserChallengeProgressRecord,
} from "../types/challenges";
import { INITIAL_CHALLENGES } from "../data/challenges.data";
import { INITIAL_MODULES } from "../data/modules.data";
import type { SupabaseService } from "./supabase.service";

export type PublicChallenge = Omit<
  ChallengeRecord,
  "solution" | "test_cases"
>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toPublicChallenge({
  solution: _solution,
  test_cases: _testCases,
  ...challenge
}: ChallengeRecord): PublicChallenge {
  return challenge;
}

export function evaluateChallengeAnswer(
  challenge: Pick<ChallengeRecord, "solution" | "test_cases">,
  answer: string,
): boolean {
  const normalizedAnswer = answer.trim().toLowerCase();
  if (!normalizedAnswer) return false;

  const accepted = new Set<string>();
  if (typeof challenge.solution === "string" && challenge.solution.trim()) {
    accepted.add(challenge.solution.trim().toLowerCase());
  }

  if (Array.isArray(challenge.test_cases)) {
    for (const tc of challenge.test_cases) {
      if (
        tc &&
        typeof tc === "object" &&
        "accept" in tc &&
        Array.isArray((tc as { accept?: unknown }).accept)
      ) {
        for (const candidate of (tc as { accept: unknown[] }).accept) {
          if (typeof candidate === "string" && candidate.trim()) {
            accepted.add(candidate.trim().toLowerCase());
          }
        }
      }
    }
  }

  if (accepted.size === 0) return false;
  return accepted.has(normalizedAnswer);
}

export class ChallengesService {
  private readonly fallbackChallenges: ChallengeRecord[] =
    INITIAL_CHALLENGES.map((c) => ({ ...c }));
  private readonly fallbackProgress: UserChallengeProgressRecord[] = [];

  constructor(private readonly supabase?: SupabaseService) {}

  private get useDatabase(): boolean {
    return Boolean(this.supabase?.isPublicConfigured);
  }

  async findAll(moduleIdOrSlug?: string): Promise<ChallengeRecord[]> {
    if (!this.useDatabase || !this.supabase) {
      let filtered = this.fallbackChallenges;
      if (moduleIdOrSlug) {
        const mod = INITIAL_MODULES.find(
          (m) => m.id === moduleIdOrSlug || m.slug === moduleIdOrSlug,
        );
        filtered = filtered.filter(
          (c) =>
            c.module_id === moduleIdOrSlug ||
            c.module_slug === moduleIdOrSlug ||
            (mod && c.module_slug === mod.slug),
        );
      }
      return [...filtered].sort((a, b) => a.order_index - b.order_index);
    }

    const client = this.supabase.getPublicClient();
    const [challengesRes, modulesRes, lessonsRes] = await Promise.all([
      client
        .from("challenges")
        .select("*")
        .order("order_index", { ascending: true }),
      client.from("modules").select("id, slug"),
      client.from("lessons").select("id, slug"),
    ]);

    if (challengesRes.error) {
      throw new Error(challengesRes.error.message);
    }
    if (modulesRes.error) {
      throw new Error(modulesRes.error.message);
    }
    if (lessonsRes.error) {
      throw new Error(lessonsRes.error.message);
    }

    const moduleSlugById = new Map<string, string>(
      ((modulesRes.data ?? []) as { id: string; slug: string }[]).map((m) => [
        m.id,
        m.slug,
      ]),
    );
    const lessonSlugById = new Map<string, string>(
      ((lessonsRes.data ?? []) as { id: string; slug: string }[]).map((l) => [
        l.id,
        l.slug,
      ]),
    );

    const rows = ((challengesRes.data ?? []) as ChallengeRecord[]).map(
      (row) => ({
        ...row,
        module_slug: row.module_id
          ? moduleSlugById.get(row.module_id) ?? null
          : null,
        lesson_slug: row.lesson_id
          ? lessonSlugById.get(row.lesson_id) ?? null
          : null,
      }),
    );

    if (!moduleIdOrSlug) return rows;

    const modSlugFromCode = INITIAL_MODULES.find(
      (m) => m.id === moduleIdOrSlug || m.slug === moduleIdOrSlug,
    )?.slug;

    return rows.filter(
      (c) =>
        c.module_id === moduleIdOrSlug ||
        c.module_slug === moduleIdOrSlug ||
        (modSlugFromCode && c.module_slug === modSlugFromCode),
    );
  }

  async findPublicAll(moduleIdOrSlug?: string): Promise<PublicChallenge[]> {
    return (await this.findAll(moduleIdOrSlug)).map(toPublicChallenge);
  }

  async findOne(idOrSlug: string): Promise<ChallengeRecord> {
    const all = await this.findAll();
    const challenge = all.find(
      (c) => c.id === idOrSlug || c.slug === idOrSlug,
    );
    if (!challenge) {
      throw new Error("Challenge not found.");
    }
    return challenge;
  }

  async findPublicOne(idOrSlug: string): Promise<PublicChallenge> {
    return toPublicChallenge(await this.findOne(idOrSlug));
  }

  async findByLesson(lessonIdOrSlug: string): Promise<ChallengeRecord[]> {
    const bareSlug = lessonIdOrSlug.replace(/^lesson-/, "");
    const all = await this.findAll();
    return all
      .filter(
        (c) =>
          c.lesson_id === lessonIdOrSlug ||
          c.lesson_slug === lessonIdOrSlug ||
          c.lesson_slug === bareSlug ||
          (UUID_RE.test(lessonIdOrSlug) && c.lesson_id === lessonIdOrSlug),
      )
      .sort((a, b) => a.order_index - b.order_index);
  }

  async findPublicByLesson(
    lessonIdOrSlug: string,
  ): Promise<PublicChallenge[]> {
    return (await this.findByLesson(lessonIdOrSlug)).map(toPublicChallenge);
  }

  async findUserProgress(
    userId: string,
    accessToken?: string,
  ): Promise<UserChallengeProgressRecord[]> {
    if (!this.useDatabase || !this.supabase) {
      return this.fallbackProgress.filter((p) => p.user_id === userId);
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("user_challenge_progress")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as UserChallengeProgressRecord[];
  }

  async submitAttempt(dto: {
    userId: string;
    accessToken?: string;
    challengeIdOrSlug: string;
    answer: string;
    timeSpent?: number;
  }): Promise<{
    challengeId: string;
    correct: boolean;
    completed: boolean;
    xpEarned: number;
    isNewCompletion: boolean;
    progress: UserChallengeProgressRecord;
  }> {
    const challenge = await this.findOne(dto.challengeIdOrSlug);
    const correct = evaluateChallengeAnswer(challenge, dto.answer);
    const timeSpent = Math.max(0, Math.floor(dto.timeSpent ?? 0));
    const now = new Date().toISOString();

    if (!this.useDatabase || !this.supabase) {
      const existing = this.fallbackProgress.find(
        (p) => p.user_id === dto.userId && p.challenge_id === challenge.id,
      );
      const wasCompleted = existing?.completed ?? false;

      if (existing) {
        existing.attempts += 1;
        existing.time_spent = (existing.time_spent ?? 0) + timeSpent;
        existing.updated_at = now;
        if (correct && !existing.completed) {
          existing.completed = true;
          existing.completed_at = now;
        }
        return {
          challengeId: challenge.id,
          correct,
          completed: existing.completed,
          xpEarned: correct && !wasCompleted ? challenge.xp_points : 0,
          isNewCompletion: correct && !wasCompleted,
          progress: existing,
        };
      }

      const created: UserChallengeProgressRecord = {
        id: randomUUID(),
        user_id: dto.userId,
        challenge_id: challenge.id,
        completed: correct,
        attempts: 1,
        time_spent: timeSpent,
        completed_at: correct ? now : null,
        created_at: now,
        updated_at: now,
      };
      this.fallbackProgress.push(created);

      return {
        challengeId: challenge.id,
        correct,
        completed: created.completed,
        xpEarned: correct ? challenge.xp_points : 0,
        isNewCompletion: correct,
        progress: created,
      };
    }

    if (!dto.accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    const client = this.supabase.getUserClient(dto.accessToken);

    const fetchExisting = async (): Promise<UserChallengeProgressRecord | null> => {
      const { data, error } = await client
        .from("user_challenge_progress")
        .select("*")
        .eq("user_id", dto.userId)
        .eq("challenge_id", challenge.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as UserChallengeProgressRecord | null;
    };

    let existing = await fetchExisting();

    if (!existing) {
      const { data: inserted, error: insertErr } = await client
        .from("user_challenge_progress")
        .insert({
          user_id: dto.userId,
          challenge_id: challenge.id,
          attempts: 1,
          time_spent: timeSpent,
          completed: correct,
          completed_at: correct ? now : null,
        })
        .select("*")
        .single();

      if (!insertErr && inserted) {
        return {
          challengeId: challenge.id,
          correct,
          completed: correct,
          xpEarned: correct ? challenge.xp_points : 0,
          isNewCompletion: correct,
          progress: inserted as UserChallengeProgressRecord,
        };
      }

      // Concurrent first attempt inserted the row; re-read and update safely.
      existing = await fetchExisting();
      if (!existing) {
        throw new Error(insertErr?.message ?? "Failed to record challenge attempt.");
      }
    }

    const nextAttempts = (existing.attempts ?? 0) + 1;
    const nextTimeSpent = (existing.time_spent ?? 0) + timeSpent;

    if (correct && !existing.completed) {
      // Only one concurrent caller can flip `completed` from false -> true.
      const { data: transitioned, error: transErr } = await client
        .from("user_challenge_progress")
        .update({
          attempts: nextAttempts,
          time_spent: nextTimeSpent,
          completed: true,
          completed_at: now,
        })
        .eq("user_id", dto.userId)
        .eq("challenge_id", challenge.id)
        .eq("completed", false)
        .select("*")
        .maybeSingle();

      if (transErr) {
        throw new Error(transErr.message);
      }

      if (transitioned) {
        return {
          challengeId: challenge.id,
          correct: true,
          completed: true,
          xpEarned: challenge.xp_points,
          isNewCompletion: true,
          progress: transitioned as UserChallengeProgressRecord,
        };
      }

      // A concurrent request already completed it; re-read so we preserve `completed: true`.
      existing = (await fetchExisting()) ?? existing;
    }

    // Update attempts and time_spent without ever clearing `completed`.
    const { data: updated, error: updateErr } = await client
      .from("user_challenge_progress")
      .update({
        attempts: Math.max((existing.attempts ?? 0) + 1, nextAttempts),
        time_spent: (existing.time_spent ?? 0) + timeSpent,
      })
      .eq("user_id", dto.userId)
      .eq("challenge_id", challenge.id)
      .select("*")
      .single();

    if (updateErr) {
      throw new Error(updateErr.message);
    }

    const saved = updated as UserChallengeProgressRecord;
    return {
      challengeId: challenge.id,
      correct,
      completed: Boolean(saved.completed),
      xpEarned: 0,
      isNewCompletion: false,
      progress: saved,
    };
  }
}
