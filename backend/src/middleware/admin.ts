import {
  type NextFunction,
  type Response,
} from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";

export function hasAdminRole(user: AuthenticatedUser): boolean {
  const appRole = user.appMetadata.role;
  if (typeof appRole === "string" && appRole === "admin") return true;

  const appRoles = user.appMetadata.roles;
  if (Array.isArray(appRoles) && appRoles.includes("admin")) return true;

  return user.role === "admin";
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
