import {
  type NextFunction,
  type Response,
} from "express";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";
import {
  createTokenVerifier,
  type TokenVerifier,
  type TokenVerifierOptions,
} from "../services/token-verifier";

export interface AuthMiddlewareOptions extends TokenVerifierOptions {
  verifier?: TokenVerifier;
  /** Called after a token is verified, e.g. to record presence. */
  onAuthenticated?: (user: AuthenticatedUser) => void;
}

export function createAuthMiddleware(options: AuthMiddlewareOptions = {}) {
  const verifier = options.verifier ?? createTokenVerifier(options);

  if (!verifier.isConfigured) {
    console.warn(
      "Supabase auth is not configured. Set SUPABASE_URL or SUPABASE_JWT_SECRET.",
    );
  }

  function extractToken(req: AuthenticatedRequest): string | null {
    const header = req.headers.authorization;
    if (!header) return null;

    const spaceIdx = header.indexOf(" ");
    if (spaceIdx <= 0) return null;
    const scheme = header.slice(0, spaceIdx);
    const value = header.slice(spaceIdx + 1).trim();
    return scheme.toLowerCase() === "bearer" && value ? value : null;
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
      console.warn(
        `[AUTH_FAIL] Missing bearer token: ${req.method} ${req.originalUrl} from ${req.ip}`,
      );
      res.status(401).json({ message: "Missing bearer token." });
      return;
    }

    try {
      const payload = await verifier.verify(token);

      if (!payload.sub || typeof payload.sub !== "string") {
        console.warn(
          `[AUTH_FAIL] Token missing sub: ${req.method} ${req.originalUrl} from ${req.ip}`,
        );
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
      console.warn(
        `[AUTH_FAIL] Invalid or expired token: ${req.method} ${req.originalUrl} from ${req.ip}`,
      );
      res.status(401).json({ message: "Invalid or expired token." });
    }
  };
}
