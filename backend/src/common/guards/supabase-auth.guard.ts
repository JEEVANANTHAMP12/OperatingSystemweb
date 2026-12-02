import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import jwt from "jsonwebtoken";
import jwksClient, { type JwksClient } from "jwks-rsa";

import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "../types/authenticated-user";

type SupabaseJwtPayload = jwt.JwtPayload & {
  sub?: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

const SUPABASE_AUDIENCE = "authenticated";

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(SupabaseAuthGuard.name);
  private readonly secret: string | null;
  private readonly issuer: string | null;
  private readonly jwks: JwksClient | null;
  private readonly isConfigured: boolean;

  constructor(config: ConfigService) {
    const url =
      config.get<string>("SUPABASE_URL") ??
      config.get<string>("NEXT_PUBLIC_SUPABASE_URL");
    const secret = config.get<string>("SUPABASE_JWT_SECRET");

    this.secret = secret?.trim() || null;
    this.issuer = url ? `${url.trim().replace(/\/$/, "")}/auth/v1` : null;
    this.jwks = this.issuer
      ? jwksClient({
          jwksUri: `${this.issuer}/.well-known/jwks.json`,
          cache: true,
          rateLimit: true,
        })
      : null;
    this.isConfigured = Boolean(this.secret || this.jwks);

    if (!this.isConfigured) {
      this.logger.warn(
        "Supabase auth is not configured. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_JWT_SECRET.",
      );
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        "Authentication is not configured. Set SUPABASE_URL and/or SUPABASE_JWT_SECRET on the API.",
      );
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException("Missing bearer token.");
    }

    const payload = await this.verify(token);

    if (!payload.sub) {
      throw new UnauthorizedException("Token is missing a subject.");
    }

    const user: AuthenticatedUser = {
      id: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
      role: typeof payload.role === "string" ? payload.role : null,
      userMetadata: payload.user_metadata ?? {},
      appMetadata: payload.app_metadata ?? {},
      token,
    };

    request.user = user;
    return true;
  }

  private extractToken(request: AuthenticatedRequest): string | null {
    const header = request.headers.authorization;
    if (!header) return null;

    const [scheme, value] = header.split(" ");
    return scheme?.toLowerCase() === "bearer" && value ? value : null;
  }

  private async verify(token: string): Promise<SupabaseJwtPayload> {
    try {
      if (this.secret) {
        return jwt.verify(token, this.secret, {
          audience: SUPABASE_AUDIENCE,
        }) as SupabaseJwtPayload;
      }

      if (!this.jwks) {
        throw new Error("No JWT verification method is configured.");
      }

      const decoded = jwt.decode(token, { complete: true });
      if (!decoded || typeof decoded === "string" || !decoded.header.kid) {
        throw new Error("Token does not contain a key id.");
      }

      const signingKey = await this.jwks.getSigningKey(decoded.header.kid);

      return jwt.verify(token, signingKey.getPublicKey(), {
        audience: SUPABASE_AUDIENCE,
        issuer: this.issuer ?? undefined,
        algorithms: ["RS256", "ES256"],
      }) as SupabaseJwtPayload;
    } catch {
      throw new UnauthorizedException("Invalid or expired token.");
    }
  }
}
