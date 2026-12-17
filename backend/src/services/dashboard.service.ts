import { calculateLearningStreak, LESSON_XP } from "../lib/domain";
import { InMemoryCacheStore, type CacheStore } from "./cache.service";
import type { SupabaseService } from "./supabase.service";

const STATIC_CURRICULUM_TTL_MS = 5 * 60_000;

type ModuleRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
};

type LessonRow = {
  id: string;
  module_id: string;
  title: string;
  slug: string;
  description: string;
  duration: string;
  level: string;
  order: number;
};

type ProgressRow = {
  lesson_id: string;
  completed: boolean;
  completed_at: string | null;
};

type ChallengeProgressRow = {
  challenge_id: string;
  completed: boolean;
  completed_at: string | null;
};

type ChallengeRow = {
  id: string;
  module_id: string | null;
  lesson_id: string | null;
  title: string;
  xp_points: number;
  order_index: number;
};

type CertificationRow = {
  id: string;
  module_id: string;
  certificate_code: string;
  issued_at: string;
};

type UserBadgeRow = {
  badge_id: string;
  earned_at: string;
};

type ProfileRow = {
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
};

type DashboardActivity = {
  id: string;
  type: "lesson" | "challenge";
  title: string;
  moduleTitle: string | null;
  completedAt: string;
};

export type DashboardResponse = {
  generatedAt: string;
  user: {
    fullName: string | null;
    avatarUrl: string | null;
    memberSince: string | null;
  };
  stats: {
    lessonsCompleted: number;
    lessonsTotal: number;
    xpEarned: number;
    minutesLearned: number;
    streakDays: number;
    challengesCompleted: number;
    certificationsEarned: number;
    badgesEarned: number;
  };
  continueLearning: {
    moduleId: string;
    moduleTitle: string;
    moduleSlug: string;
    moduleDescription: string;
    lessonId: string | null;
    lessonSlug: string | null;
    lessonTitle: string | null;
    completedLessons: number;
    totalLessons: number;
    progressPct: number;
  } | null;
  modules: {
    id: string;
    title: string;
    slug: string;
    description: string;
    totalLessons: number;
    completedLessons: number;
    progressPct: number;
    nextLessonSlug: string | null;
    nextLessonTitle: string | null;
  }[];
  recentActivity: DashboardActivity[];
};

function parseMinutes(duration: string): number {
  const match = duration.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 0;
}

function pct(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

export class DashboardService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly cache: CacheStore = new InMemoryCacheStore(64),
  ) {}

  private async getStaticCurriculum(accessToken: string): Promise<{
    modules: ModuleRow[];
    lessons: LessonRow[];
    challenges: ChallengeRow[];
  }> {
    return this.cache.getOrSet(
      "dashboard:static-curriculum",
      STATIC_CURRICULUM_TTL_MS,
      async () => {
        const reader = this.supabase.isAdminConfigured
          ? this.supabase.getAdminClient()
          : this.supabase.getUserClient(accessToken);

        const [modulesResult, lessonsResult, challengesResult] =
          await Promise.all([
            reader
              .from("modules")
              .select("id, title, slug, description, order")
              .order("order", { ascending: true }),
            reader
              .from("lessons")
              .select(
                "id, module_id, title, slug, description, duration, level, order",
              )
              .order("order", { ascending: true }),
            reader
              .from("challenges")
              .select("id, module_id, lesson_id, title, xp_points, order_index")
              .order("order_index", { ascending: true }),
          ]);

        const firstError =
          modulesResult.error ?? lessonsResult.error ?? challengesResult.error;
        if (firstError) {
          throw new Error(firstError.message);
        }

        return {
          modules: (modulesResult.data ?? []) as ModuleRow[],
          lessons: (lessonsResult.data ?? []) as LessonRow[],
          challenges: (challengesResult.data ?? []) as ChallengeRow[],
        };
      },
    );
  }

  async getForUser(
    userId: string,
    accessToken: string,
  ): Promise<DashboardResponse> {
    const client = this.supabase.getUserClient(accessToken);

    const [
      { modules, lessons, challenges },
      progressResult,
      challengeProgressResult,
      certificationsResult,
      userBadgesResult,
      profileResult,
    ] = await Promise.all([
      this.getStaticCurriculum(accessToken),
      client
        .from("progress")
        .select("lesson_id, completed, completed_at")
        .eq("user_id", userId),
      client
        .from("user_challenge_progress")
        .select("challenge_id, completed, completed_at")
        .eq("user_id", userId),
      client
        .from("certifications")
        .select("id, module_id, certificate_code, issued_at")
        .eq("user_id", userId),
      client
        .from("user_badges")
        .select("badge_id, earned_at")
        .eq("user_id", userId),
      client
        .from("profiles")
        .select("full_name, avatar_url, created_at")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    const firstError =
      progressResult.error ??
      challengeProgressResult.error ??
      certificationsResult.error ??
      userBadgesResult.error ??
      profileResult.error;

    if (firstError) {
      throw new Error(firstError.message);
    }

    const progress = (progressResult.data ?? []) as ProgressRow[];
    const challengeProgress = (challengeProgressResult.data ??
      []) as ChallengeProgressRow[];
    const certifications = (certificationsResult.data ??
      []) as CertificationRow[];
    const userBadges = (userBadgesResult.data ?? []) as UserBadgeRow[];
    const profile = (profileResult.data as ProfileRow | null) ?? null;

    const completedLessonIds = new Set(
      progress
        .filter((row) => row.completed)
        .map((row) => row.lesson_id),
    );
    const completedLessons = lessons.filter((lesson) =>
      completedLessonIds.has(lesson.id),
    );

    const lessonsByModule = new Map<string, LessonRow[]>();
    for (const lesson of lessons) {
      const group = lessonsByModule.get(lesson.module_id) ?? [];
      group.push(lesson);
      lessonsByModule.set(lesson.module_id, group);
    }
    for (const group of lessonsByModule.values()) {
      group.sort((a, b) => a.order - b.order);
    }

    const challengesById = new Map(
      challenges.map((challenge) => [challenge.id, challenge]),
    );
    const completedChallenges = challengeProgress.filter(
      (row) => row.completed,
    );
    const challengeXp = completedChallenges.reduce(
      (total, row) =>
        total + (challengesById.get(row.challenge_id)?.xp_points ?? LESSON_XP),
      0,
    );

    const minutesLearned = completedLessons.reduce(
      (total, lesson) => total + parseMinutes(lesson.duration),
      0,
    );

    const streakDates = [
      ...progress
        .filter((row) => row.completed && row.completed_at)
        .map((row) => row.completed_at as string),
      ...completedChallenges
        .filter((row) => row.completed_at)
        .map((row) => row.completed_at as string),
    ];

    const moduleSummaries = modules
      .map((module) => {
        const moduleLessons = lessonsByModule.get(module.id) ?? [];
        const completedLessonsInModule = moduleLessons.filter((lesson) =>
          completedLessonIds.has(lesson.id),
        ).length;
        const nextLesson =
          moduleLessons.find((lesson) => !completedLessonIds.has(lesson.id)) ??
          null;

        return {
          id: module.id,
          title: module.title,
          slug: module.slug,
          description: module.description,
          totalLessons: moduleLessons.length,
          completedLessons: completedLessonsInModule,
          progressPct: pct(completedLessonsInModule, moduleLessons.length),
          nextLessonSlug: nextLesson?.slug ?? null,
          nextLessonTitle: nextLesson?.title ?? null,
        };
      })
      .filter((module) => module.totalLessons > 0);

    const continueModule =
      moduleSummaries.find(
        (module) => module.completedLessons < module.totalLessons,
      ) ?? null;

    const moduleById = new Map(modules.map((module) => [module.id, module]));
    const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));

    const recentActivity: DashboardActivity[] = [
      ...progress
        .filter((row) => row.completed && row.completed_at)
        .map((row) => {
          const lesson = lessonById.get(row.lesson_id);
          return {
            id: `lesson-${row.lesson_id}`,
            type: "lesson" as const,
            title: lesson?.title ?? "Lesson completed",
            moduleTitle: lesson ? (moduleById.get(lesson.module_id)?.title ?? null) : null,
            completedAt: row.completed_at as string,
          };
        }),
      ...completedChallenges
        .filter((row) => row.completed_at)
        .map((row) => {
          const challenge = challengesById.get(row.challenge_id);
          return {
            id: `challenge-${row.challenge_id}`,
            type: "challenge" as const,
            title: challenge?.title ?? "Challenge completed",
            moduleTitle:
              challenge?.module_id
                ? (moduleById.get(challenge.module_id)?.title ?? null)
                : null,
            completedAt: row.completed_at as string,
          };
        }),
    ]
      .sort(
        (a, b) =>
          new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
      )
      .slice(0, 8);

    return {
      generatedAt: new Date().toISOString(),
      user: {
        fullName: profile?.full_name ?? null,
        avatarUrl: profile?.avatar_url ?? null,
        memberSince: profile?.created_at ?? null,
      },
      stats: {
        lessonsCompleted: completedLessons.length,
        lessonsTotal: lessons.length,
        xpEarned: completedLessons.length * LESSON_XP + challengeXp,
        minutesLearned,
        streakDays: calculateLearningStreak(streakDates),
        challengesCompleted: completedChallenges.length,
        certificationsEarned: certifications.length,
        badgesEarned: userBadges.length,
      },
      continueLearning: continueModule
        ? {
            moduleId: continueModule.id,
            moduleTitle: continueModule.title,
            moduleSlug: continueModule.slug,
            moduleDescription: continueModule.description,
            lessonId:
              lessons.find(
                (lesson) => lesson.slug === continueModule.nextLessonSlug,
              )?.id ?? null,
            lessonSlug: continueModule.nextLessonSlug,
            lessonTitle: continueModule.nextLessonTitle,
            completedLessons: continueModule.completedLessons,
            totalLessons: continueModule.totalLessons,
            progressPct: continueModule.progressPct,
          }
        : null,
      modules: moduleSummaries,
      recentActivity,
    };
  }
}
