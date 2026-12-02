import {
  type NextFunction,
  type Response,
} from "express";
import jwt from "jsonwebtoken";
import jwksClient, { type JwksClient } from "jwks-rsa";

import type { AuthenticatedRequest, AuthenticatedUser } from "../types/entities";

const SUPABASE_AUDIENCE = "authenticated";

export interface AuthMiddlewareOptions {
  issuer?: string | null;
  secret?: string | null;
  jwksUri?: string | null;
}

export function createAuthMiddleware(options: AuthMiddlewareOptions = {}) {
  const secret = options.secret ?? null;
  const issuer = options.issuer ?? null;
  const jwksUri =
    options.jwksUri ??
    (issuer ? `${issuer.replace(/\/$/, "")}/.well-known/jwks.json` : null);
  const jwks = jwksUri
    ? jwksClient({ jwksUri, cache: true, rateLimit: true })
    : null;

  const isConfigured = Boolean(secret || jwks);

  if (!isConfigured) {
    console.warn(
      "Supabase auth is not configured. Set SUPABASE_URL or SUPABASE_JWT_SECRET.",
    );
  }

  async function verify(token: string): Promise<any> {
    try {
      if (secret) {
        return jwt.verify(token, secret, {
          audience: SUPABASE_AUDIENCE,
        });
      }

      if (!jwks) {
        throw new Error("No JWT verification method is configured.");
      }

      const decoded = jwt.decode(token, { complete: true });
      if (!decoded || typeof decoded === "string" || !decoded.header.kid) {
        throw new Error("Token does not contain a key id.");
      }

      const signingKey = await jwks.getSigningKey(decoded.header.kid);

      return jwt.verify(token, signingKey.getPublicKey(), {
        audience: SUPABASE_AUDIENCE,
        issuer: issuer ?? undefined,
        algorithms: ["RS256", "ES256"],
      });
    } catch {
      throw new Error("Invalid or expired token.");
    }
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
    if (!isConfigured) {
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
      const payload = await verify(token);

      if (!payload.sub) {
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

      next();
    } catch {
      res.status(401).json({ message: "Invalid or expired token." });
    }
  };
}
