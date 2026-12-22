import { ApiError, apiFetch } from "@/lib/api";
import {
  getLocalCurriculum,
  getLocalLessonBySlug,
} from "@/lib/local-curriculum";
import type {
  AdminAnalytics,
  AdminCookieConsentsData,
  AdminEmailsData,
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
  ModuleRecord,
  ProgressRecord,
  UserBadgeRecord,
  UserChallengeProgressRecord,
} from "@/lib/types";

/**
 * API service layer for the OSLearn Cloudflare Workers API.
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

export type ProgressSummary = {
  lessonsCompleted: number;
  lessonsTotal: number;
  completionPct: number;
  xpEarned: number;
  streakDays: number;
  challengesCompleted: number;
};

export type ProgressUpdateResponse = {
  progress: ProgressRecord;
  newlyIssuedCertification?: CertificationRecord | null;
  newlyAwardedBadges?: { badge: BadgeRecord; isNew: boolean }[];
  summary?: ProgressSummary | null;
};

type ProfileResponse = {
  profile: MyProfile;
};

export type ChallengeAttemptResponse = {
  challengeId: string;
  correct: boolean;
  completed: boolean;
  attempts?: number;
  xpEarned: number;
  isNewCompletion: boolean;
  newlyAwardedBadges?: { badge: BadgeRecord; isNew: boolean }[];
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
// Curriculum (bundled MDX + optional API lesson fallback)
// ---------------------------------------------------------------------------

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
 * Returns the bundled 13-module / 53-lesson curriculum synchronously.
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

  const data = await apiFetch<ProgressListResponse>("/progress", {
    token: accessToken,
  });

  return data.progress ?? [];
}

/** PUT /api/progress/:lessonId — mark a lesson complete/incomplete and return rewards. */
export async function updateLessonProgress(
  accessToken: string,
  lessonId: string,
  completed = true,
): Promise<ProgressUpdateResponse> {
  const data = await apiFetch<ProgressUpdateResponse>(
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

  return data;
}

/** PUT /api/progress/:lessonId — mark a lesson complete or incomplete. */
export async function markLessonCompleted(
  accessToken: string,
  lessonId: string,
  completed = true,
): Promise<ProgressRecord> {
  const data = await updateLessonProgress(accessToken, lessonId, completed);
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

/** GET /api/challenges/:id — a single challenge by UUID or slug. */
export async function getChallenge(id: string): Promise<ChallengeRecord> {
  return apiFetch<ChallengeRecord>(`/challenges/${encodeURIComponent(id)}`);
}

/** GET /api/challenges/lesson/:lessonId — challenges for a lesson slug or id. */
export async function getChallengesByLesson(
  lessonIdOrSlug: string,
): Promise<ChallengeRecord[]> {
  const data = await apiFetch<ChallengeRecord[]>(
    `/challenges/lesson/${encodeURIComponent(lessonIdOrSlug)}`,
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

  const data = await apiFetch<UserChallengeProgressResponse>(
    "/challenges/user/progress",
    { token: accessToken },
  );
  return data.progress ?? [];
}

// ---------------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------------

/** GET /api/certifications — user's certifications. */
export async function getUserCertifications(
  accessToken: string | null,
): Promise<CertificationRecord[]> {
  if (!accessToken) return [];

  const data = await apiFetch<CertificationListResponse>("/certifications", {
    token: accessToken,
  });
  return data.certifications ?? [];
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
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/** POST /api/certifications — create a certification for a module id or slug. */
export async function createCertification(
  accessToken: string,
  moduleId: string,
): Promise<CertificationRecord> {
  return apiFetch<CertificationRecord>("/certifications", {
    method: "POST",
    token: accessToken,
    body: { moduleId },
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

  const data = await apiFetch<UserBadgeListResponse>("/badges/user", {
    token: accessToken,
  });
  return data.badges ?? [];
}

/** POST /api/badges/check-and-award — the API derives eligibility from verified records. */
export async function checkAndAwardBadges(
  accessToken: string,
): Promise<{ badge: BadgeRecord; isNew: boolean }[]> {
  const data = await apiFetch<BadgeAwardResponse>("/badges/check-and-award", {
    method: "POST",
    token: accessToken,
    body: {},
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

/** POST /api/users/me/welcome — send the one-time welcome email for a new user. */
export async function triggerWelcomeEmail(
  accessToken: string,
): Promise<{ sent: boolean }> {
  return apiFetch<{ sent: boolean }>("/users/me/welcome", {
    method: "POST",
    token: accessToken,
  });
}

// ---------------------------------------------------------------------------
// Admin operations
// ---------------------------------------------------------------------------

/** GET /api/admin/overview — API, database, and user health for the admin console. */
export async function getAdminOverview(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminOverview> {
  return apiFetch<AdminOverview>("/admin/overview", {
    token: accessToken,
    signal,
  });
}

/** POST /api/presence/heartbeat — marks the current user as active right now. */
export async function sendPresenceHeartbeat(
  accessToken: string,
): Promise<void> {
  await apiFetch("/presence/heartbeat", {
    method: "POST",
    token: accessToken,
    timeoutMs: 8000,
  });
}

/** GET /api/admin/users — paginated account list with progress counts. */
export async function getAdminUsers(
  accessToken: string,
  options: { search?: string; page?: number; perPage?: number; signal?: AbortSignal } = {},
): Promise<AdminUsersResult> {
  const params = new URLSearchParams();
  if (options.search) params.set("search", options.search);
  if (options.page) params.set("page", String(options.page));
  if (options.perPage) params.set("perPage", String(options.perPage));
  const suffix = params.size > 0 ? `?${params.toString()}` : "";

  return apiFetch<AdminUsersResult>(`/admin/users${suffix}`, {
    token: accessToken,
    signal: options.signal,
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
  });
}

/** GET /api/admin/analytics — signups, activity, and learning progress. */
export async function getAdminAnalytics(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminAnalytics> {
  return apiFetch<AdminAnalytics>("/admin/analytics", {
    token: accessToken,
    signal,
  });
}

/** GET /api/admin/system — health, build info, and recent API logs. */
export async function getAdminSystem(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminSystem> {
  return apiFetch<AdminSystem>("/admin/system", {
    token: accessToken,
    signal,
  });
}

/** GET /api/admin/emails — SMTP status, delivery summary, and user email statuses. */
export async function getAdminEmails(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminEmailsData> {
  return apiFetch<AdminEmailsData>("/admin/emails", {
    token: accessToken,
    signal,
  });
}

/** POST /api/admin/emails/test — verify SMTP and send a test email. */
export async function testAdminEmail(
  accessToken: string,
  to?: string,
): Promise<{ ok: boolean; to: string; message: string }> {
  return apiFetch<{ ok: boolean; to: string; message: string }>(
    "/admin/emails/test",
    {
      method: "POST",
      token: accessToken,
      body: to ? { to } : {},
    },
  );
}

/** POST /api/admin/emails/send — send custom email or broadcast to learners. */
export async function sendAdminEmail(
  accessToken: string,
  payload: {
    mode:
      | "single"
      | "all_learners"
      | "pending_welcome"
      | "pending_progress"
      | "all_progress";
    to?: string;
    subject: string;
    message: string;
  },
): Promise<{ sent: number; failed: number; errors: string[] }> {
  return apiFetch<{ sent: number; failed: number; errors: string[] }>(
    "/admin/emails/send",
    {
      method: "POST",
      token: accessToken,
      body: payload,
    },
  );
}

/** POST /api/admin/emails/welcome/:id — send/resend welcome email to a specific user. */
export async function sendAdminWelcomeEmail(
  accessToken: string,
  userId: string,
): Promise<{ sent: boolean; to: string }> {
  return apiFetch<{ sent: boolean; to: string }>(
    `/admin/emails/welcome/${encodeURIComponent(userId)}`,
    {
      method: "POST",
      token: accessToken,
    },
  );
}

/** POST /api/admin/emails/progress/:id — send/resend progress update email to a specific user. */
export async function sendAdminProgressEmail(
  accessToken: string,
  userId: string,
): Promise<{ sent: boolean; to: string }> {
  return apiFetch<{ sent: boolean; to: string }>(
    `/admin/emails/progress/${encodeURIComponent(userId)}`,
    {
      method: "POST",
      token: accessToken,
    },
  );
}

/** POST /api/privacy/cookie-consent — record the user's chosen cookie preferences. */
export async function saveCookieConsentRemote(
  payload: {
    visitorId: string;
    essential: true;
    preferences: boolean;
    analytics: boolean;
    action: "accept_all" | "reject_non_essential" | "custom";
    policyVersion: string;
  },
  accessToken?: string | null,
): Promise<{ saved: boolean }> {
  return apiFetch<{ saved: boolean }>("/privacy/cookie-consent", {
    method: "POST",
    token: accessToken ?? undefined,
    body: payload,
  });
}

/** GET /api/admin/cookie-consents — inspect collected user cookie consent choices. */
export async function getAdminCookieConsents(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminCookieConsentsData> {
  return apiFetch<AdminCookieConsentsData>("/admin/cookie-consents", {
    token: accessToken,
    signal,
  });
}
