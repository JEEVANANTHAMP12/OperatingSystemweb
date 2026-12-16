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
const HS_ALGORITHMS: jwt.Algorithm[] = ["HS256"];
const ASYMMETRIC_ALGORITHMS: jwt.Algorithm[] = ["RS256", "ES256"];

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
        const decoded = jwt.decode(token, { complete: true });
        if (!decoded || typeof decoded === "string") {
          throw new Error("Invalid token format.");
        }

        const alg = decoded.header.alg;
        const kid = decoded.header.kid;
        const verifyOptions: jwt.VerifyOptions = {
          audience: AUDIENCE,
          ...(issuer ? { issuer } : {}),
        };

        if (alg?.startsWith("HS")) {
          if (!secret) {
            throw new Error("Symmetric JWT secret is not configured.");
          }
          return jwt.verify(token, secret, {
            ...verifyOptions,
            algorithms: HS_ALGORITHMS,
          }) as TokenPayload;
        }

        if (jwks && kid) {
          const signingKey = await jwks.getSigningKey(kid);
          return jwt.verify(token, signingKey.getPublicKey(), {
            ...verifyOptions,
            algorithms: ASYMMETRIC_ALGORITHMS,
          }) as TokenPayload;
        }

        if (secret && !alg) {
          return jwt.verify(token, secret, {
            ...verifyOptions,
            algorithms: HS_ALGORITHMS,
          }) as TokenPayload;
        }

        throw new Error("Unsupported token algorithm or missing key id.");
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

  return false;
}
