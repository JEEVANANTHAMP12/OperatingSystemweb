import { randomUUID } from "node:crypto";
import type { BadgeRecord, UserBadgeRecord } from "../types/challenges";
import { INITIAL_BADGES } from "../data/challenges.data";
import type { SupabaseService } from "./supabase.service";

export function calculateLearningStreak(
  dates: Array<string | null | undefined>,
  now = new Date(),
): number {
  const activeDays = new Set(
    dates
      .filter((d): d is string => Boolean(d))
      .map((d) => new Date(d).toISOString().slice(0, 10)),
  );
  if (activeDays.size === 0) return 0;

  const cursor = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (!activeDays.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (activeDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function badgeCriteriaMet(
  criteria: Record<string, unknown>,
  stats: {
    lessonsCompleted: number;
    challengesCompleted: number;
    streak: number;
    certificationsEarned: number;
  },
): boolean {
  if (
    typeof criteria.lessons_completed === "number" &&
    stats.lessonsCompleted >= criteria.lessons_completed
  ) {
    return true;
  }
  if (
    typeof criteria.challenges_completed === "number" &&
    stats.challengesCompleted >= criteria.challenges_completed
  ) {
    return true;
  }
  if (
    typeof criteria.streak === "number" &&
    stats.streak >= criteria.streak
  ) {
    return true;
  }
  if (
    typeof criteria.certifications_earned === "number" &&
    stats.certificationsEarned >= criteria.certifications_earned
  ) {
    return true;
  }
  return false;
}

export class BadgesService {
  private readonly fallbackBadges: BadgeRecord[] = INITIAL_BADGES.map((b) => ({
    ...b,
  }));
  private readonly fallbackUserBadges: UserBadgeRecord[] = [];

  constructor(private readonly supabase?: SupabaseService) {}

  private get useDatabase(): boolean {
    return Boolean(this.supabase?.isPublicConfigured);
  }

  async findAll(): Promise<BadgeRecord[]> {
    if (!this.useDatabase || !this.supabase) {
      return [...this.fallbackBadges];
    }

    const { data, error } = await this.supabase
      .getPublicClient()
      .from("badges")
      .select("id, slug, name, description, icon, criteria, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as BadgeRecord[];
  }

  async findUserBadges(
    userId: string,
    accessToken?: string,
  ): Promise<UserBadgeRecord[]> {
    if (!this.useDatabase || !this.supabase) {
      return this.fallbackUserBadges.filter((b) => b.user_id === userId);
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    const { data, error } = await this.supabase
      .getUserClient(accessToken)
      .from("user_badges")
      .select("id, user_id, badge_id, earned_at")
      .eq("user_id", userId)
      .order("earned_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as UserBadgeRecord[];
  }

  async checkAndAwardForUser(
    userId: string,
    accessToken?: string,
    fallbackStats?: {
      lessonsCompleted: number;
      challengesCompleted: number;
      streak: number;
      certificationsEarned: number;
    },
  ): Promise<{ badge: BadgeRecord; isNew: boolean }[]> {
    if (!this.useDatabase || !this.supabase) {
      const stats = fallbackStats ?? {
        lessonsCompleted: 0,
        challengesCompleted: 0,
        streak: 0,
        certificationsEarned: 0,
      };
      const awarded: { badge: BadgeRecord; isNew: boolean }[] = [];
      for (const badge of this.fallbackBadges) {
        const already = this.fallbackUserBadges.some(
          (ub) => ub.user_id === userId && ub.badge_id === badge.id,
        );
        if (already) continue;
        if (badgeCriteriaMet(badge.criteria, stats)) {
          this.fallbackUserBadges.push({
            id: randomUUID(),
            user_id: userId,
            badge_id: badge.id,
            earned_at: new Date().toISOString(),
          });
          awarded.push({ badge, isNew: true });
        }
      }
      return awarded;
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    if (!this.supabase.isAdminConfigured) {
      return [];
    }

    const userClient = this.supabase.getUserClient(accessToken);
    const [
      progressRes,
      challengeRes,
      certsRes,
      badgesRes,
      userBadgesRes,
    ] = await Promise.all([
      userClient
        .from("progress")
        .select("completed, completed_at")
        .eq("user_id", userId),
      userClient
        .from("user_challenge_progress")
        .select("completed, completed_at")
        .eq("user_id", userId),
      userClient.from("certifications").select("id").eq("user_id", userId),
      userClient
        .from("badges")
        .select("id, slug, name, description, icon, criteria, created_at"),
      userClient
        .from("user_badges")
        .select("badge_id")
        .eq("user_id", userId),
    ]);

    const firstError =
      progressRes.error ??
      challengeRes.error ??
      certsRes.error ??
      badgesRes.error ??
      userBadgesRes.error;

    if (firstError) {
      throw new Error(firstError.message);
    }

    const progressRows = (progressRes.data ?? []) as {
      completed: boolean;
      completed_at: string | null;
    }[];
    const challengeRows = (challengeRes.data ?? []) as {
      completed: boolean;
      completed_at: string | null;
    }[];

    const completedLessons = progressRows.filter((r) => r.completed);
    const completedChallenges = challengeRows.filter((r) => r.completed);
    const streak = calculateLearningStreak([
      ...completedLessons.map((r) => r.completed_at),
      ...completedChallenges.map((r) => r.completed_at),
    ]);

    const stats = {
      lessonsCompleted: completedLessons.length,
      challengesCompleted: completedChallenges.length,
      streak,
      certificationsEarned: (certsRes.data ?? []).length,
    };

    const existingBadgeIds = new Set(
      ((userBadgesRes.data ?? []) as { badge_id: string }[]).map(
        (r) => r.badge_id,
      ),
    );
    const allBadges = (badgesRes.data ?? []) as BadgeRecord[];

    const toAward = allBadges.filter(
      (badge) =>
        !existingBadgeIds.has(badge.id) &&
        badgeCriteriaMet(badge.criteria ?? {}, stats),
    );

    if (toAward.length === 0) return [];

    const adminClient = this.supabase.getAdminClient();
    const { data: insertedRows, error: insertErr } = await adminClient
      .from("user_badges")
      .upsert(
        toAward.map((badge) => ({
          user_id: userId,
          badge_id: badge.id,
        })),
        { onConflict: "user_id,badge_id", ignoreDuplicates: true },
      )
      .select("badge_id");

    if (insertErr) {
      throw new Error(insertErr.message);
    }

    const insertedIds = new Set(
      ((insertedRows ?? []) as { badge_id: string }[]).map((r) => r.badge_id),
    );
    return toAward
      .filter((badge) => insertedIds.has(badge.id))
      .map((badge) => ({ badge, isNew: true }));
  }
}
