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

const CHALLENGE_ATTEMPT_WINDOW_MS = 60_000;
const CHALLENGE_ATTEMPT_MAX_PER_CHALLENGE = 10;
const CHALLENGE_ATTEMPT_MAX_KEYS = 10_000;

export function createChallengeAttemptLimiter(
  maxAttempts = CHALLENGE_ATTEMPT_MAX_PER_CHALLENGE,
  windowMs = CHALLENGE_ATTEMPT_WINDOW_MS,
) {
  const buckets = new Map<string, number[]>();
  let lastCleanup = Date.now();

  return (key: string): { allowed: boolean; retryAfterSeconds: number } => {
    const now = Date.now();
    const windowStart = now - windowMs;

    if (
      now - lastCleanup >= windowMs ||
      (!buckets.has(key) && buckets.size >= CHALLENGE_ATTEMPT_MAX_KEYS)
    ) {
      lastCleanup = now;
      for (const [k, times] of buckets) {
        const fresh = times.filter((t) => t > windowStart);
        if (fresh.length === 0) buckets.delete(k);
        else buckets.set(k, fresh);
      }
      if (!buckets.has(key) && buckets.size >= CHALLENGE_ATTEMPT_MAX_KEYS) {
        const oldest = buckets.keys().next().value;
        if (oldest !== undefined) buckets.delete(oldest);
      }
    }

    const fresh = (buckets.get(key) ?? []).filter((t) => t > windowStart);
    if (fresh.length >= maxAttempts) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(((fresh[0] ?? now) + windowMs - now) / 1000),
      );
      buckets.set(key, fresh);
      return { allowed: false, retryAfterSeconds };
    }

    fresh.push(now);
    buckets.set(key, fresh);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
