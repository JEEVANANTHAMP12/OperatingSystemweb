import {
  type NextFunction,
  type Response,
} from "express";

import type { SupabaseService } from "../services/supabase.service";
import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";

const ADMIN_ROLE_CACHE_TTL_MS = 60_000;

export function hasAdminRole(user: AuthenticatedUser): boolean {
  const appRole = user.appMetadata.role;
  if (typeof appRole === "string" && appRole === "admin") return true;

  const appRoles = user.appMetadata.roles;
  if (Array.isArray(appRoles) && appRoles.includes("admin")) return true;

  return false;
}

export type AdminMiddlewareBundle = {
  middleware: (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => Promise<void>;
  invalidateUser: (userId: string) => void;
};

type LiveRoleCheck =
  | { status: "ok"; isAdmin: boolean }
  | { status: "not_found" }
  | { status: "unavailable" };

/**
 * Verifies admin status from JWT claims and, when Supabase admin access is
 * configured, re-checks live `app_metadata` on a short TTL so revoked admins
 * are locked out promptly without waiting for JWT expiration.
 *
 * Concurrent lookups for the same user are coalesced into a single request so
 * parallel admin calls don't trigger rate limits, and transient Supabase
 * errors return 503 instead of a misleading 403 "Admin access is required."
 */
export function createAdminMiddleware(
  supabase?: SupabaseService,
): AdminMiddlewareBundle {
  const roleCache = new Map<string, { isAdmin: boolean; expiresAt: number }>();
  const inflightChecks = new Map<string, Promise<LiveRoleCheck>>();

  function invalidateUser(userId: string): void {
    roleCache.delete(userId);
    inflightChecks.delete(userId);
  }

  async function verifyLiveAdmin(userId: string): Promise<LiveRoleCheck> {
    const existing = inflightChecks.get(userId);
    if (existing) return existing;

    const promise = (async (): Promise<LiveRoleCheck> => {
      try {
        const { data, error } = await supabase!
          .getAdminClient()
          .auth.admin.getUserById(userId);

        if (error) {
          const status = (error as { status?: number }).status;
          if (status === 404) {
            return { status: "not_found" };
          }
          return { status: "unavailable" };
        }

        if (!data.user) {
          return { status: "not_found" };
        }

        const liveAdmin = hasAdminRole({
          id: data.user.id,
          email: data.user.email ?? null,
          role: data.user.role ?? null,
          userMetadata: data.user.user_metadata ?? {},
          appMetadata: data.user.app_metadata ?? {},
          token: "",
        });

        roleCache.set(userId, {
          isAdmin: liveAdmin,
          expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS,
        });

        return { status: "ok", isAdmin: liveAdmin };
      } catch {
        return { status: "unavailable" };
      } finally {
        inflightChecks.delete(userId);
      }
    })();

    inflightChecks.set(userId, promise);
    return promise;
  }

  async function middleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (!req.user || !hasAdminRole(req.user)) {
      res.status(403).json({ message: "Admin access is required." });
      return;
    }

    if (!supabase?.isAdminConfigured) {
      if (process.env.NODE_ENV === "production") {
        res.status(503).json({ message: "Unable to verify admin privileges." });
        return;
      }
      next();
      return;
    }

    const userId = req.user.id;
    const now = Date.now();
    const cached = roleCache.get(userId);
    if (cached && cached.expiresAt > now) {
      if (!cached.isAdmin) {
        res.status(403).json({ message: "Admin access is required." });
        return;
      }
      next();
      return;
    }

    const result = await verifyLiveAdmin(userId);
    if (result.status === "not_found") {
      res.status(403).json({ message: "Admin access is required." });
      return;
    }
    if (result.status === "unavailable") {
      res.status(503).json({ message: "Unable to verify admin privileges." });
      return;
    }
    if (!result.isAdmin) {
      res.status(403).json({ message: "Admin access is required." });
      return;
    }

    next();
  }

  return { middleware, invalidateUser };
}

export function adminMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user || !hasAdminRole(req.user)) {
    res.status(403).json({ message: "Admin access is required." });
    return;
  }

  next();
}
