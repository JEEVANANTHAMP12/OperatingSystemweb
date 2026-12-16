import {
  type NextFunction,
  type Response,
} from "express";

import type { SupabaseService } from "../services/supabase.service";
import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";

const ADMIN_ROLE_CACHE_TTL_MS = 15_000;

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

/**
 * Verifies admin status from JWT claims and, when Supabase admin access is
 * configured, re-checks live `app_metadata` on a short TTL so revoked admins
 * are locked out immediately without waiting for JWT expiration.
 */
export function createAdminMiddleware(
  supabase?: SupabaseService,
): AdminMiddlewareBundle {
  const roleCache = new Map<string, { isAdmin: boolean; expiresAt: number }>();

  function invalidateUser(userId: string): void {
    roleCache.delete(userId);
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

    try {
      const { data, error } = await supabase
        .getAdminClient()
        .auth.admin.getUserById(userId);
      if (error || !data.user) {
        res.status(403).json({ message: "Admin access is required." });
        return;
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
        expiresAt: now + ADMIN_ROLE_CACHE_TTL_MS,
      });

      if (!liveAdmin) {
        res.status(403).json({ message: "Admin access is required." });
        return;
      }

      next();
    } catch {
      res.status(503).json({ message: "Unable to verify admin privileges." });
    }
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
