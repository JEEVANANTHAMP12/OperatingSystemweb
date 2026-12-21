import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from "jose";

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
const ASYMMETRIC_ALGORITHMS = ["RS256", "ES256"];
const textEncoder = new TextEncoder();

export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const secret = options.secret?.trim() || null;
  const secretKey = secret ? textEncoder.encode(secret) : null;
  const issuer = options.issuer?.trim() || null;
  const jwksUri =
    options.jwksUri?.trim() ||
    (issuer ? `${issuer.replace(/\/$/, "")}/.well-known/jwks.json` : null);

  let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
  if (jwksUri) {
    try {
      jwks = createRemoteJWKSet(new URL(jwksUri));
    } catch {
      jwks = null;
    }
  }

  return {
    isConfigured: Boolean(secretKey || jwks),
    async verify(token: string): Promise<TokenPayload> {
      try {
        const header = decodeProtectedHeader(token);
        const alg = header.alg;
        const verifyOptions = {
          audience: AUDIENCE,
          ...(issuer ? { issuer } : {}),
        };

        if (alg === "HS256") {
          if (!secretKey) {
            throw new Error("Symmetric JWT secret is not configured.");
          }
          const { payload } = await jwtVerify(token, secretKey, {
            ...verifyOptions,
            algorithms: ["HS256"],
          });
          return payload as TokenPayload;
        }

        if (alg && ASYMMETRIC_ALGORITHMS.includes(alg) && jwks && header.kid) {
          const { payload } = await jwtVerify(token, jwks, {
            ...verifyOptions,
            algorithms: ASYMMETRIC_ALGORITHMS,
          });
          return payload as TokenPayload;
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
