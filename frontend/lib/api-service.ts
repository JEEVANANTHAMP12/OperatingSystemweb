import { ApiError, apiFetch } from "@/lib/api";
import {
  getLocalCurriculum,
  getLocalLessonBySlug,
} from "@/lib/local-curriculum";
import type {
  AdminAnalytics,
  AdminOverview,
  AdminSystem,
  AdminUsersResult,
  BadgeRecord,
  CertificationRecord,
  ChallengeRecord,
  CurriculumResult,
  DashboardData,
  LessonDetail,
  LessonResult,
  LessonSummary,
  ModuleRecord,
  ProgressRecord,
  UserBadgeRecord,
  UserChallengeProgressRecord,
} from "@/lib/types";

/**
 * API service layer for the Express backend.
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

/** GET /api/lessons/:slug — one lesson plus its module (served from bundled content). */
export async function getLessonBySlug(slug: string): Promise<LessonResult> {
  const local = getLocalLessonBySlug(slug);
  if (local) {
    return { lesson: local, error: null };
  }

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
  const local = getLocalCurriculum();
  return { ...local, error: null };
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/** GET /api/dashboard — per-user dashboard cards, computed from Supabase. */
export async function getDashboard(
  accessToken: string | null,
): Promise<DashboardData> {
  if (!accessToken) {
    throw new Error("Sign in to load your dashboard.");
  }

  return apiFetch<DashboardData>("/dashboard", { token: accessToken });
}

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
// Admin operations
// ---------------------------------------------------------------------------

/** GET /api/admin/overview — API, database, and user health for the admin console. */
export async function getAdminOverview(
  accessToken: string,
): Promise<AdminOverview> {
  return apiFetch<AdminOverview>("/admin/overview", {
    token: accessToken,
    timeoutMs: 8000,
  });
}

/** POST /api/presence/heartbeat — marks the current user as active right now. */
export async function sendPresenceHeartbeat(
  accessToken: string,
): Promise<void> {
  await apiFetch("/presence/heartbeat", {
    method: "POST",
    token: accessToken,
    timeoutMs: 6000,
  });
}

/** GET /api/admin/users — paginated account list with progress counts. */
export async function getAdminUsers(
  accessToken: string,
  options: { search?: string; page?: number; perPage?: number } = {},
): Promise<AdminUsersResult> {
  const params = new URLSearchParams();
  if (options.search) params.set("search", options.search);
  if (options.page) params.set("page", String(options.page));
  if (options.perPage) params.set("perPage", String(options.perPage));
  const suffix = params.size > 0 ? `?${params.toString()}` : "";

  return apiFetch<AdminUsersResult>(`/admin/users${suffix}`, {
    token: accessToken,
    timeoutMs: 8000,
  });
}

/** PATCH /api/admin/users/:id/role — grant or revoke admin access. */
export async function setAdminUserRole(
  accessToken: string,
  userId: string,
  role: "admin" | "user",
): Promise<{ id: string; email: string | null; isAdmin: boolean }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    token: accessToken,
    body: { role },
    timeoutMs: 8000,
  });
}

/** GET /api/admin/analytics — signups, activity, and learning progress. */
export async function getAdminAnalytics(
  accessToken: string,
): Promise<AdminAnalytics> {
  return apiFetch<AdminAnalytics>("/admin/analytics", {
    token: accessToken,
    timeoutMs: 8000,
  });
}

/** GET /api/admin/system — health, build info, and recent API logs. */
export async function getAdminSystem(
  accessToken: string,
): Promise<AdminSystem> {
  return apiFetch<AdminSystem>("/admin/system", {
    token: accessToken,
    timeoutMs: 8000,
  });
}
