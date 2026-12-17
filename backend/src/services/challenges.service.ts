import { randomUUID } from "node:crypto";
import type {
  ChallengeRecord,
  UserChallengeProgressRecord,
} from "../types/challenges";
import { INITIAL_CHALLENGES } from "../data/challenges.data";
import { INITIAL_MODULES } from "../data/modules.data";
import { InMemoryCacheStore, type CacheStore } from "./cache.service";
import type { SupabaseService } from "./supabase.service";

const CHALLENGES_CACHE_TTL_MS = 5 * 60_000;

export type PublicChallenge = Omit<
  ChallengeRecord,
  "solution" | "test_cases"
>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_CHALLENGE_COLUMNS =
  "id, slug, module_id, lesson_id, title, description, type, instructions, starter_code, order_index, xp_points, created_at, updated_at";
const FULL_CHALLENGE_COLUMNS = `${PUBLIC_CHALLENGE_COLUMNS}, solution, test_cases`;

function filterChallengesByLesson(
  rows: ChallengeRecord[],
  lessonIdOrSlug: string,
): ChallengeRecord[] {
  const bareSlug = lessonIdOrSlug.replace(/^lesson-/, "");
  return rows
    .filter(
      (c) =>
        c.lesson_id === lessonIdOrSlug ||
        c.lesson_slug === lessonIdOrSlug ||
        c.lesson_slug === bareSlug ||
        (UUID_RE.test(lessonIdOrSlug) && c.lesson_id === lessonIdOrSlug),
    )
    .sort((a, b) => a.order_index - b.order_index);
}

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

  constructor(
    private readonly supabase?: SupabaseService,
    private readonly cache: CacheStore = new InMemoryCacheStore(64),
  ) {}

  private get useDatabase(): boolean {
    return Boolean(this.supabase?.isPublicConfigured);
  }

  private async fetchChallenges(options: {
    includeSecrets: boolean;
    moduleIdOrSlug?: string;
  }): Promise<ChallengeRecord[]> {
    const { includeSecrets, moduleIdOrSlug } = options;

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

    // `public.challenges` revokes SELECT on `solution` and `test_cases` from
    // `anon`/`authenticated`, so grading reads use `service_role` when available
    // while public endpoints select only the non-sensitive columns.
    const useAdmin = includeSecrets && this.supabase.isAdminConfigured;
    const client = useAdmin
      ? this.supabase.getAdminClient()
      : this.supabase.getPublicClient();
    const selectColumns = useAdmin
      ? FULL_CHALLENGE_COLUMNS
      : PUBLIC_CHALLENGE_COLUMNS;

    const cacheKey = `challenges:all:${useAdmin ? "full" : "public"}`;
    const rows = await this.cache.getOrSet(
      cacheKey,
      CHALLENGES_CACHE_TTL_MS,
      async () => {
        const [challengesRes, modulesRes, lessonsRes] = await Promise.all([
          client
            .from("challenges")
            .select(selectColumns)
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
          ((modulesRes.data ?? []) as { id: string; slug: string }[]).map(
            (m) => [m.id, m.slug],
          ),
        );
        const lessonSlugById = new Map<string, string>(
          ((lessonsRes.data ?? []) as { id: string; slug: string }[]).map(
            (l) => [l.id, l.slug],
          ),
        );

        return (
          (challengesRes.data ?? []) as unknown as Partial<ChallengeRecord>[]
        ).map((row) => {
          const fallback =
            includeSecrets && !useAdmin
              ? this.fallbackChallenges.find(
                  (c) => (row.slug && c.slug === row.slug) || c.id === row.id,
                )
              : undefined;

          const mapped: ChallengeRecord = {
            ...(row as ChallengeRecord),
            module_slug: row.module_id
              ? moduleSlugById.get(row.module_id) ?? null
              : null,
            lesson_slug: row.lesson_id
              ? lessonSlugById.get(row.lesson_id) ?? null
              : null,
            solution: includeSecrets
              ? row.solution !== undefined
                ? row.solution
                : (fallback?.solution ?? null)
              : null,
            test_cases: includeSecrets
              ? row.test_cases !== undefined
                ? row.test_cases
                : (fallback?.test_cases ?? [])
              : [],
          };
          return mapped;
        });
      },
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

  async findAll(moduleIdOrSlug?: string): Promise<ChallengeRecord[]> {
    return this.fetchChallenges({ includeSecrets: true, moduleIdOrSlug });
  }

  async findPublicAll(moduleIdOrSlug?: string): Promise<PublicChallenge[]> {
    return (
      await this.fetchChallenges({ includeSecrets: false, moduleIdOrSlug })
    ).map(toPublicChallenge);
  }

  async findOne(idOrSlug: string): Promise<ChallengeRecord> {
    const all = await this.fetchChallenges({ includeSecrets: true });
    const challenge = all.find(
      (c) => c.id === idOrSlug || c.slug === idOrSlug,
    );
    if (!challenge) {
      throw new Error("Challenge not found.");
    }
    return challenge;
  }

  async findPublicOne(idOrSlug: string): Promise<PublicChallenge> {
    const all = await this.fetchChallenges({ includeSecrets: false });
    const challenge = all.find(
      (c) => c.id === idOrSlug || c.slug === idOrSlug,
    );
    if (!challenge) {
      throw new Error("Challenge not found.");
    }
    return toPublicChallenge(challenge);
  }

  async findByLesson(lessonIdOrSlug: string): Promise<ChallengeRecord[]> {
    const all = await this.fetchChallenges({ includeSecrets: true });
    return filterChallengesByLesson(all, lessonIdOrSlug);
  }

  async findPublicByLesson(
    lessonIdOrSlug: string,
  ): Promise<PublicChallenge[]> {
    const all = await this.fetchChallenges({ includeSecrets: false });
    return filterChallengesByLesson(all, lessonIdOrSlug).map(toPublicChallenge);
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
    challengeTitle: string;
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
          challengeTitle: challenge.title,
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
        challengeTitle: challenge.title,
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

    const client = this.supabase.isAdminConfigured
      ? this.supabase.getAdminClient()
      : this.supabase.getUserClient(dto.accessToken);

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
          challengeTitle: challenge.title,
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
          challengeTitle: challenge.title,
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
      challengeTitle: challenge.title,
      correct,
      completed: Boolean(saved.completed),
      xpEarned: 0,
      isNewCompletion: false,
      progress: saved,
    };
  }
}
