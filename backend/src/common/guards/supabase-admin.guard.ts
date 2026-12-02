import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";

import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "../types/authenticated-user";

function hasAdminRole(user: AuthenticatedUser): boolean {
  const appRole = user.appMetadata.role;
  if (typeof appRole === "string" && appRole === "admin") return true;

  const appRoles = user.appMetadata.roles;
  if (Array.isArray(appRoles) && appRoles.includes("admin")) return true;

  return user.role === "admin";
}

/**
 * Use after SupabaseAuthGuard. Allows curriculum writes only for users whose
 * Supabase app_metadata contains { "role": "admin" } (or roles: ["admin"]).
 */
@Injectable()
export class SupabaseAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.user || !hasAdminRole(request.user)) {
      throw new ForbiddenException("Admin access is required.");
    }

    return true;
  }
}
