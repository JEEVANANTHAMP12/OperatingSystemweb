import jwt from "jsonwebtoken";
import jwksClient, { type JwksClient } from "jwks-rsa";

export type TokenPayload = {
  sub?: unknown;
  email?: unknown;
  role?: unknown;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export interface TokenVerifierOptions {
  issuer?: string | null;
  secret?: string | null;
  jwksUri?: string | null;
}

export type TokenVerifier = {
  isConfigured: boolean;
  verify: (token: string) => Promise<TokenPayload>;
};

const AUDIENCE = "authenticated";

export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const secret = options.secret ?? null;
  const issuer = options.issuer ?? null;
  const jwksUri =
    options.jwksUri ??
    (issuer ? `${issuer.replace(/\/$/, "")}/.well-known/jwks.json` : null);
  const jwks: JwksClient | null = jwksUri
    ? jwksClient({ jwksUri, cache: true, rateLimit: true })
    : null;

  return {
    isConfigured: Boolean(secret || jwks),
    async verify(token: string): Promise<TokenPayload> {
      try {
        if (secret) {
          return jwt.verify(token, secret, { audience: AUDIENCE }) as TokenPayload;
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
          audience: AUDIENCE,
          issuer: issuer ?? undefined,
          algorithms: ["RS256", "ES256"],
        }) as TokenPayload;
      } catch {
        throw new Error("Invalid or expired token.");
      }
    },
  };
}

export function hasAdminPayload(payload: TokenPayload): boolean {
  const appRole = payload.app_metadata?.role;
  if (typeof appRole === "string" && appRole === "admin") return true;

  const appRoles = payload.app_metadata?.roles;
  if (Array.isArray(appRoles) && appRoles.includes("admin")) return true;

  return payload.role === "admin";
}
