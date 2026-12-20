/**
 * Tiny in-memory cache for admin console data.
 *
 * The admin pages are read-mostly dashboards. Keeping the last successful
 * response lets us paint real numbers immediately when a route is revisited
 * (or when the user navigates back), while a background request revalidates.
 */

type CacheEntry<T> = {
  value: T;
  at: number;
};

/** Shared cache keys so prefetching and pages never drift apart. */
export const ADMIN_CACHE_KEYS = {
  overview: "admin:overview",
  analytics: "admin:analytics",
  system: "admin:system",
  emails: "admin:emails",
  users: (search = "", page = 1) => `admin:users:${search}:${page}`,
} as const;

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export function readAdminCache<T>(
  key: string,
  maxAgeMs = Number.POSITIVE_INFINITY,
): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (maxAgeMs !== Number.POSITIVE_INFINITY && Date.now() - entry.at > maxAgeMs) {
    return null;
  }
  return entry.value as T;
}

export function readAdminCacheAt(key: string): Date | null {
  const entry = cache.get(key);
  return entry ? new Date(entry.at) : null;
}

export function writeAdminCache<T>(key: string, value: T): void {
  cache.set(key, { value, at: Date.now() });
}

export function clearAdminCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    inflight.clear();
    return;
  }

  for (const key of [...cache.keys()]) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
  for (const key of [...inflight.keys()]) {
    if (key.startsWith(prefix)) inflight.delete(key);
  }
}

/**
 * Fetch through the cache. Concurrent callers for the same key share a single
 * request, which avoids the duplicate calls caused by React StrictMode and
 * quick route transitions.
 */
export function fetchAdminCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { maxAgeMs?: number } = {},
): Promise<T> {
  const maxAgeMs = options.maxAgeMs ?? 0;
  if (maxAgeMs > 0) {
    const cached = readAdminCache<T>(key, maxAgeMs);
    if (cached !== null) return Promise.resolve(cached);
  }

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = fetcher()
    .then((value) => {
      writeAdminCache(key, value);
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}
