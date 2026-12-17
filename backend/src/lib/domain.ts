export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const LESSON_XP = 10;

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
