import { ADMIN_CACHE_KEYS, fetchAdminCached } from "@/lib/admin-cache";
import {
  getAdminAnalytics,
  getAdminSystem,
  getAdminUsers,
} from "@/lib/api-service";

// Prefetched data stays reusable for a short window so hovering between admin
// routes never triggers another full request.
const PREFETCH_MAX_AGE_MS = 15_000;

/**
 * Warm the other admin sections once the current page is idle. Navigating to
 * Users / Analytics / System then paints from cache instead of a skeleton.
 */
export function prefetchAdminConsole(accessToken: string): void {
  void fetchAdminCached(
    ADMIN_CACHE_KEYS.users("", 1),
    () => getAdminUsers(accessToken, { page: 1, perPage: 20 }),
    { maxAgeMs: PREFETCH_MAX_AGE_MS },
  ).catch(() => {
    // Prefetching is best-effort.
  });

  void fetchAdminCached(
    ADMIN_CACHE_KEYS.analytics,
    () => getAdminAnalytics(accessToken),
    { maxAgeMs: PREFETCH_MAX_AGE_MS },
  ).catch(() => {
    // Prefetching is best-effort.
  });

  void fetchAdminCached(
    ADMIN_CACHE_KEYS.system,
    () => getAdminSystem(accessToken),
    { maxAgeMs: PREFETCH_MAX_AGE_MS },
  ).catch(() => {
    // Prefetching is best-effort.
  });
}
