import { ApiError, apiFetch } from "@/lib/api";
import type {
  BadgeRecord,
  CertificationRecord,
  ChallengeRecord,
  CurriculumResult,
  LessonDetail,
  LessonResult,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
  ProgressRecord,
  UserBadgeRecord,
  UserChallengeProgressRecord,
  UserStats,
} from "@/lib/types";

/**
 * API service layer for the NestJS backend.
 *
 * The browser calls these functions directly; they forward the Supabase access
 * token to the API so the token never has to be stored in client state.
 */

export type MyProfile = {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

type ProgressListResponse = {
  progress: ProgressRecord[];
};

type ProgressItemResponse = {
  progress: ProgressRecord;
};

type ProfileResponse = {
  profile: MyProfile;
};

type ChallengeAttemptResponse = {
  challengeId: string;
  correct: boolean;
  completed: boolean;
  xpEarned: number;
  isNewCompletion: boolean;
  message: string;
};

type ChallengeListResponse = {
  challenges: ChallengeRecord[];
};

type UserChallengeProgressResponse = {
  progress: UserChallengeProgressRecord[];
};

type CertificationListResponse = {
  certifications: CertificationRecord[];
};

type CertificateVerifyResponse = {
  valid: boolean;
  certification: CertificationRecord | null;
};

type BadgeListResponse = {
  badges: BadgeRecord[];
};

type UserBadgeListResponse = {
  badges: UserBadgeRecord[];
};

type BadgeAwardResponse = {
  awarded: { badge: BadgeRecord; isNew: boolean }[];
};

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to load curriculum data.";
}

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

/** GET /api/modules — all modules in curriculum order. */
export async function getModules(): Promise<ModuleRecord[]> {
  const data = await apiFetch<ModuleRecord[]>("/modules");
  return data ?? [];
}

/** GET /api/modules/:id — a single module. */
export async function getModule(moduleId: string): Promise<ModuleRecord> {
  return apiFetch<ModuleRecord>(
    `/modules/${encodeURIComponent(moduleId)}`,
  );
}

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------

/** GET /api/lessons — every lesson, optionally filtered by module. */
export async function getLessons(moduleId?: string): Promise<LessonSummary[]> {
  const query = moduleId
    ? `?moduleId=${encodeURIComponent(moduleId)}`
    : "";
  const data = await apiFetch<LessonSummary[]>(`/lessons${query}`);
  return data ?? [];
}

/** GET /api/lessons?moduleId=:id — lessons that belong to one module. */
export async function getLessonsByModule(
  moduleId: string,
): Promise<LessonSummary[]> {
  return getLessons(moduleId);
}

/** GET /api/lessons/:slug — one lesson plus its module. */
export async function getLessonBySlug(slug: string): Promise<LessonResult> {
  try {
    const lesson = await apiFetch<LessonDetail & { module: ModuleRecord }>(
      `/lessons/${encodeURIComponent(slug)}`,
    );

    return { lesson, error: null };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { lesson: null, error: "Lesson not found." };
    }

    return { lesson: null, error: errorMessage(error) };
  }
}

/**
 * Composes /modules and /lessons into the shape the landing, learn, and
 * dashboard pages render. On failure it returns an empty curriculum plus a
 * human-readable error so the UI can show a setup notice instead of crashing.
 */
export async function getCurriculum(): Promise<CurriculumResult> {
  try {
    const [modules, lessons] = await Promise.all([getModules(), getLessons()]);

    const lessonsByModule = new Map<string, LessonSummary[]>();
    for (const lesson of lessons) {
      const group = lessonsByModule.get(lesson.module_id) ?? [];
      group.push(lesson);
      lessonsByModule.set(lesson.module_id, group);
    }

    const modulesWithLessons: ModuleWithLessons[] = modules.map((module) => ({
      ...module,
      lessons: lessonsByModule.get(module.id) ?? [],
    }));

    return { modules: modulesWithLessons, lessons, error: null };
  } catch (error) {
    return { modules: [], lessons: [], error: errorMessage(error) };
  }
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/** GET /api/progress — the signed-in user's progress records. */
export async function getUserProgress(
  accessToken: string | null,
): Promise<ProgressRecord[]> {
  if (!accessToken) return [];

  try {
    const data = await apiFetch<ProgressListResponse>("/progress", {
      token: accessToken,
    });

    return data.progress ?? [];
  } catch {
    return [];
  }
}

/** PUT /api/progress/:lessonId — mark a lesson complete or incomplete. */
export async function markLessonCompleted(
  accessToken: string,
  lessonId: string,
  completed = true,
): Promise<ProgressRecord> {
  const data = await apiFetch<ProgressItemResponse>(
    `/progress/${encodeURIComponent(lessonId)}`,
    {
      method: "PUT",
      token: accessToken,
      body: { completed },
    },
  );

  if (!data.progress) {
    throw new Error("The API did not return the updated progress record.");
  }

  return data.progress;
}

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

/** GET /api/challenges — all challenges, optionally filtered by module. */
export async function getChallenges(
  moduleId?: string,
): Promise<ChallengeRecord[]> {
  const query = moduleId ? `?moduleId=${encodeURIComponent(moduleId)}` : "";
  const data = await apiFetch<ChallengeRecord[]>(`/challenges${query}`);
  return data ?? [];
}

/** GET /api/challenges/:id — a single challenge. */
export async function getChallenge(id: string): Promise<ChallengeRecord> {
  return apiFetch<ChallengeRecord>(`/challenges/${encodeURIComponent(id)}`);
}

/** GET /api/challenges/lesson/:lessonId — challenges for a lesson. */
export async function getChallengesByLesson(
  lessonId: string,
): Promise<ChallengeRecord[]> {
  const data = await apiFetch<ChallengeRecord[]>(
    `/challenges/lesson/${encodeURIComponent(lessonId)}`,
  );
  return data ?? [];
}

/** POST /api/challenges/:id/attempt — submit a challenge answer. */
export async function submitChallengeAttempt(
  accessToken: string,
  challengeId: string,
  answer: string,
  timeSpent = 0,
): Promise<ChallengeAttemptResponse> {
  return apiFetch<ChallengeAttemptResponse>(
    `/challenges/${encodeURIComponent(challengeId)}/attempt`,
    {
      method: "POST",
      token: accessToken,
      body: { answer, timeSpent },
    },
  );
}

/** GET /api/challenges/user/progress — user's challenge progress. */
export async function getUserChallengeProgress(
  accessToken: string | null,
): Promise<UserChallengeProgressRecord[]> {
  if (!accessToken) return [];

  try {
    const data = await apiFetch<UserChallengeProgressResponse>(
      "/challenges/user/progress",
      { token: accessToken },
    );
    return data.progress ?? [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------------

/** GET /api/certifications — user's certifications. */
export async function getUserCertifications(
  accessToken: string | null,
): Promise<CertificationRecord[]> {
  if (!accessToken) return [];

  try {
    const data = await apiFetch<CertificationListResponse>(
      "/certifications",
      { token: accessToken },
    );
    return data.certifications ?? [];
  } catch {
    return [];
  }
}

/** GET /api/certifications/verify/:code — verify a certificate publicly. */
export async function verifyCertificate(
  certificateCode: string,
): Promise<CertificationRecord | null> {
  try {
    const data = await apiFetch<CertificateVerifyResponse>(
      `/certifications/verify/${encodeURIComponent(certificateCode)}`,
    );
    return data.certification ?? null;
  } catch {
    return null;
  }
}

/** POST /api/certifications — create a certification. */
export async function createCertification(
  accessToken: string,
  moduleId: string,
  certificateCode: string,
): Promise<CertificationRecord> {
  return apiFetch<CertificationRecord>("/certifications", {
    method: "POST",
    token: accessToken,
    body: { moduleId, certificateCode },
  });
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

/** GET /api/badges — all available badges. */
export async function getBadges(): Promise<BadgeRecord[]> {
  const data = await apiFetch<BadgeListResponse>("/badges");
  return data.badges ?? [];
}

/** GET /api/badges/user — user's earned badges. */
export async function getUserBadges(
  accessToken: string | null,
): Promise<UserBadgeRecord[]> {
  if (!accessToken) return [];

  try {
    const data = await apiFetch<UserBadgeListResponse>(
      "/badges/user",
      { token: accessToken },
    );
    return data.badges ?? [];
  } catch {
    return [];
  }
}

/** POST /api/badges/check-and-award — check and award badges based on stats. */
export async function checkAndAwardBadges(
  accessToken: string,
  stats: {
    lessonsCompleted?: number;
    challengesCompleted?: number;
    streak?: number;
    certificationsEarned?: number;
  },
): Promise<{ badge: BadgeRecord; isNew: boolean }[]> {
  const data = await apiFetch<BadgeAwardResponse>("/badges/check-and-award", {
    method: "POST",
    token: accessToken,
    body: stats,
  });
  return data.awarded ?? [];
}

// ---------------------------------------------------------------------------
// Profile (Users module)
// ---------------------------------------------------------------------------

/** GET /api/users/me — the signed-in user's profile. */
export async function getMyProfile(
  accessToken: string,
): Promise<MyProfile> {
  const data = await apiFetch<ProfileResponse>("/users/me", {
    token: accessToken,
  });

  return data.profile;
}

/** PATCH /api/users/me — update the signed-in user's profile. */
export async function updateMyProfile(
  accessToken: string,
  updates: { fullName?: string | null; avatarUrl?: string | null },
): Promise<MyProfile> {
  const data = await apiFetch<ProfileResponse>("/users/me", {
    method: "PATCH",
    token: accessToken,
    body: updates,
  });

  return data.profile;
}

// ---------------------------------------------------------------------------
// Admin: Modules & Lessons CRUD
// ---------------------------------------------------------------------------

export type ModuleInput = {
  title: string;
  slug: string;
  description: string;
  order: number;
};

export type LessonInput = {
  moduleId: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  duration: string;
  level: string;
  order: number;
};

export async function createModule(
  accessToken: string,
  input: ModuleInput,
): Promise<ModuleRecord> {
  return apiFetch<ModuleRecord>("/modules", {
    method: "POST",
    token: accessToken,
    body: input,
  });
}

export async function updateModule(
  accessToken: string,
  id: string,
  input: Partial<ModuleInput>,
): Promise<ModuleRecord> {
  return apiFetch<ModuleRecord>(`/modules/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token: accessToken,
    body: input,
  });
}

export async function deleteModule(
  accessToken: string,
  id: string,
): Promise<void> {
  await apiFetch(`/modules/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token: accessToken,
  });
}

export async function createLesson(
  accessToken: string,
  input: LessonInput,
): Promise<LessonDetail> {
  return apiFetch<LessonDetail>("/lessons", {
    method: "POST",
    token: accessToken,
    body: input,
  });
}

export async function updateLesson(
  accessToken: string,
  id: string,
  input: Partial<LessonInput>,
): Promise<LessonDetail> {
  return apiFetch<LessonDetail>(`/lessons/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token: accessToken,
    body: input,
  });
}

export async function deleteLesson(
  accessToken: string,
  id: string,
): Promise<void> {
  await apiFetch(`/lessons/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token: accessToken,
  });
}
