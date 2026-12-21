import type {
  LessonSummary,
  ModuleWithLessons,
  ProgressRecord,
} from "@/lib/types";
import { localDateKey } from "@/src/components/profile/profile-constants";

export type StreakStats = {
  current: number;
  best: number;
  activeDays: number;
};

export type ActivityHeatmapDay = {
  key: string;
  label: string;
  shortDay: string;
  count: number;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
};

export type NextLessonTarget = {
  module: ModuleWithLessons;
  lesson: LessonSummary;
};

export type CompletedLessonEntry = {
  id: string;
  slug: string;
  title: string;
  duration: string;
  moduleTitle: string;
  moduleSlug: string;
  completedAt: string | null;
};

/**
 * Computes current streak, longest historical streak, and distinct active day
 * count from ISO timestamps using the learner's local calendar date.
 */
export function computeStreakStats(
  timestamps: Array<string | null | undefined>,
  now: Date = new Date(),
): StreakStats {
  const dayKeys = new Set<string>();
  for (const ts of timestamps) {
    if (!ts) continue;
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) continue;
    dayKeys.add(localDateKey(date));
  }

  if (dayKeys.size === 0) {
    return { current: 0, best: 0, activeDays: 0 };
  }

  // Current streak (counts today if active, otherwise starts from yesterday).
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  if (!dayKeys.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let current = 0;
  while (dayKeys.has(localDateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Best streak across sorted unique local calendar days.
  const sorted = Array.from(dayKeys).sort();
  let best = 0;
  let run = 0;
  let prevDayMs: number | null = null;

  for (const key of sorted) {
    const [y, m, d] = key.split("-").map(Number);
    const dayMs = Date.UTC(y, m - 1, d);
    if (prevDayMs !== null && Math.round((dayMs - prevDayMs) / 86_400_000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevDayMs = dayMs;
  }

  return { current, best, activeDays: dayKeys.size };
}

/**
 * Builds an ordered list of daily activity buckets ending today (default 28 days).
 */
export function buildActivityHeatmap(
  timestamps: Array<string | null | undefined>,
  days = 28,
  now: Date = new Date(),
): ActivityHeatmapDay[] {
  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    if (!ts) continue;
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) continue;
    const key = localDateKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const todayKey = localDateKey(now);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  const result: ActivityHeatmapDay[] = [];
  for (let i = 0; i < days; i += 1) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);
    const key = localDateKey(current);
    const count = counts.get(key) ?? 0;
    const level: 0 | 1 | 2 | 3 =
      count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;

    result.push({
      key,
      label: current.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      shortDay: current.toLocaleDateString(undefined, { weekday: "narrow" }),
      count,
      level,
      isToday: key === todayKey,
    });
  }
  return result;
}

/**
 * Finds the first incomplete lesson in curriculum order for the "Continue learning" CTA.
 */
export function findNextLesson(
  modules: ModuleWithLessons[],
  completedIds: Set<string>,
): NextLessonTarget | null {
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (!completedIds.has(lesson.id)) {
        return { module: mod, lesson };
      }
    }
  }
  return null;
}

/**
 * Returns completed lessons sorted newest-first by completion timestamp.
 */
export function sortCompletedLessons(
  modules: ModuleWithLessons[],
  progress: ProgressRecord[],
): CompletedLessonEntry[] {
  const completedAtByLessonId = new Map<string, string | null>();
  for (const row of progress) {
    if (row.completed) {
      completedAtByLessonId.set(row.lesson_id, row.completed_at ?? null);
    }
  }

  const entries: CompletedLessonEntry[] = [];
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (!completedAtByLessonId.has(lesson.id)) continue;
      entries.push({
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        duration: lesson.duration,
        moduleTitle: mod.title,
        moduleSlug: mod.slug,
        completedAt: completedAtByLessonId.get(lesson.id) ?? null,
      });
    }
  }

  entries.sort((a, b) => {
    const aMs = a.completedAt ? new Date(a.completedAt).getTime() : 0;
    const bMs = b.completedAt ? new Date(b.completedAt).getTime() : 0;
    return bMs - aMs;
  });

  return entries;
}
