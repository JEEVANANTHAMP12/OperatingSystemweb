import type { AuthenticatedUser } from "../types/entities";
import { hasAdminRole } from "../middleware/admin";

export const PRESENCE_LIVE_WINDOW_MS = 90_000;
export const PRESENCE_AWAY_WINDOW_MS = 10 * 60_000;

export type PresenceEntry = {
  id: string;
  email: string | null;
  role: string | null;
  isAdmin: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  lastSeenMs: number;
};

export type PresenceSummary = {
  live: number;
  away: number;
  tracked: number;
};

/**
 * In-memory presence tracker. Every authenticated API request refreshes the
 * user's entry, so "live users" reflects real sessions hitting this instance.
 */
export class PresenceService {
  private readonly entries = new Map<string, PresenceEntry>();

  touch(user: AuthenticatedUser, now = Date.now()): PresenceEntry {
    const existing = this.entries.get(user.id);

    const entry: PresenceEntry = {
      id: user.id,
      email: user.email ?? existing?.email ?? null,
      role: user.role,
      isAdmin: hasAdminRole(user),
      firstSeenAt: existing?.firstSeenAt ?? new Date(now).toISOString(),
      lastSeenAt: new Date(now).toISOString(),
      lastSeenMs: now,
    };

    this.entries.set(user.id, entry);
    return entry;
  }

  list(now = Date.now()): PresenceEntry[] {
    this.prune(now);
    return [...this.entries.values()].sort((a, b) => b.lastSeenMs - a.lastSeenMs);
  }

  summary(now = Date.now()): PresenceSummary {
    const entries = this.list(now);
    let live = 0;
    let away = 0;

    for (const entry of entries) {
      const idleMs = now - entry.lastSeenMs;
      if (idleMs <= PRESENCE_LIVE_WINDOW_MS) {
        live += 1;
      } else if (idleMs <= PRESENCE_AWAY_WINDOW_MS) {
        away += 1;
      }
    }

    return { live, away, tracked: entries.length };
  }

  /** Drop entries that have been idle beyond the "away" window. */
  private prune(now: number): void {
    for (const [id, entry] of this.entries) {
      if (now - entry.lastSeenMs > PRESENCE_AWAY_WINDOW_MS) {
        this.entries.delete(id);
      }
    }
  }
}
