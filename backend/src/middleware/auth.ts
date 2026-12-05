import {
  type NextFunction,
  type Response,
} from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import {
  createTokenVerifier,
  type TokenVerifierOptions,
} from "../services/token-verifier";

export interface AuthMiddlewareOptions extends TokenVerifierOptions {
  /** Called after a token is verified, e.g. to record presence. */
  onAuthenticated?: (user: AuthenticatedUser) => void;
}

export function createAuthMiddleware(options: AuthMiddlewareOptions = {}) {
  const verifier = createTokenVerifier(options);

  if (!verifier.isConfigured) {
    console.warn(
      "Supabase auth is not configured. Set SUPABASE_URL or SUPABASE_JWT_SECRET.",
    );
  }

  function extractToken(req: AuthenticatedRequest): string | null {
    const header = req.headers.authorization;
    if (!header) return null;

    const [scheme, value] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" && value ? value : null;
  }

  return async function authMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (!verifier.isConfigured) {
      res.status(503).json({
        message:
          "Authentication is not configured. Set SUPABASE_URL and/or SUPABASE_JWT_SECRET on the API.",
      });
      return;
    }

    const token = extractToken(req);

    if (!token) {
      res.status(401).json({ message: "Missing bearer token." });
      return;
    }

    try {
      const payload = await verifier.verify(token);

      if (!payload.sub || typeof payload.sub !== "string") {
        res.status(401).json({ message: "Token is missing a subject." });
        return;
      }

      req.user = {
        id: payload.sub,
        email: typeof payload.email === "string" ? payload.email : null,
        role: typeof payload.role === "string" ? payload.role : null,
        userMetadata: payload.user_metadata ?? {},
        appMetadata: payload.app_metadata ?? {},
        token,
      };

      try {
        options.onAuthenticated?.(req.user);
      } catch {
        // Presence tracking must never block authentication.
      }

      next();
    } catch {
      res.status(401).json({ message: "Invalid or expired token." });
    }
  };
}
