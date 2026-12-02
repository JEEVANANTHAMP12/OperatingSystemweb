import "server-only";

import { ApiError, apiFetch } from "@/lib/api";
import type {
  CurriculumResult,
  LessonDetail,
  LessonResult,
  LessonSummary,
  ModuleRecord,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";

/**
 * API service layer for the NestJS backend.
 *
 * Every function here is server-side: the browser talks to Next.js, and Next.js
 * forwards the Supabase access token to the API. Keeping these calls on the
 * server means the Supabase access token never has to be exposed to client JS.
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
      return { lesson: null, error: null };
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
