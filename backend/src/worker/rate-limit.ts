import {
  hasAdminPayload,
  type TokenVerifier,
} from "../services/token-verifier";

export type WorkerRateLimitConfig = {
  enabled: boolean;
  windowMs: number;
  globalMax: number;
  authMax: number;
  writeMax: number;
  healthMax: number;
  tokenVerifier?: TokenVerifier | null;
};

type Rule = {
  name: string;
  max: number;
};

const MAX_TRACKED_KEYS = 10_000;

export function classifyRequest(
  methodInput: string,
  pathname: string,
  options: WorkerRateLimitConfig,
): Rule {
  const method = methodInput.toUpperCase();

  if (method === "OPTIONS") {
    return { name: "global", max: options.globalMax };
  }
  if (pathname.startsWith("/api/health") || pathname === "/health") {
    return { name: "health", max: options.healthMax };
  }
  if (
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/presence/") ||
    pathname.startsWith("/api/admin/") ||
    pathname.startsWith("/api/certifications/verify/")
  ) {
    return { name: "auth", max: options.authMax };
  }
  if (
    pathname.includes("/attempt") ||
    (["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
      !pathname.startsWith("/api/progress/"))
  ) {
    return { name: "write", max: options.writeMax };
  }
  if (pathname.startsWith("/api/progress/") && method === "PUT") {
    return { name: "write", max: options.writeMax };
  }
  return { name: "global", max: options.globalMax };
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const spaceIdx = header.indexOf(" ");
  if (spaceIdx <= 0) return null;
  const scheme = header.slice(0, spaceIdx);
  const token = header.slice(spaceIdx + 1).trim();
  return scheme.toLowerCase() === "bearer" && token ? token : null;
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return "unknown";
}

export type RateLimitDecision = {
  allowed: boolean;
  headers: Record<string, string>;
  retryAfterSeconds?: number;
  message?: string;
};

/**
 * Best-effort per-isolate sliding-window rate limiter for Cloudflare Workers v1.
 * Shared across requests inside the same isolate; pair with Cloudflare WAF
 * Rate Limiting Rules for global enforcement across edge PoPs.
 */
export function createWorkerRateLimiter(options: WorkerRateLimitConfig) {
  const hits = new Map<string, number[]>();
  let lastCleanup = Date.now();

  function pruneExpired(now: number): void {
    lastCleanup = now;
    const windowStart = now - options.windowMs;
    for (const [key, timestamps] of hits) {
      const fresh = timestamps.filter((time) => time > windowStart);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }

  function cleanup(now: number): void {
    if (now - lastCleanup < Math.max(options.windowMs, 60_000)) return;
    pruneExpired(now);
  }

  return async function check(
    request: Request,
    pathname: string,
  ): Promise<RateLimitDecision> {
    if (!options.enabled) {
      return { allowed: true, headers: {} };
    }

    let verifiedUserId: string | null = null;
    let isAdminUser = false;
    const token = extractBearerToken(request);
    if (token && options.tokenVerifier?.isConfigured) {
      try {
        const payload = await options.tokenVerifier.verify(token);
        if (hasAdminPayload(payload)) {
          isAdminUser = true;
        }
        if (typeof payload.sub === "string" && payload.sub.length > 0) {
          verifiedUserId = payload.sub;
        }
      } catch {
        // Invalid tokens fall through to normal (stricter) limits.
      }
    }

    const now = Date.now();
    cleanup(now);
    const rule = classifyRequest(request.method, pathname, options);
    const effectiveMax = isAdminUser ? Math.max(rule.max * 4, 600) : rule.max;
    const subject = verifiedUserId
      ? `user:${verifiedUserId}`
      : `ip:${getClientIp(request)}`;
    const key = `${rule.name}:${subject}`;

    if (!hits.has(key) && hits.size >= MAX_TRACKED_KEYS) {
      pruneExpired(now);
      if (hits.size >= MAX_TRACKED_KEYS) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }
    }

    const windowStart = now - options.windowMs;
    const timestamps = (hits.get(key) ?? []).filter((time) => time > windowStart);
    const allowed = timestamps.length < effectiveMax;
    if (allowed) timestamps.push(now);
    hits.set(key, timestamps);

    const resetAt = (timestamps[0] ?? now) + options.windowMs;
    const remaining = Math.max(0, effectiveMax - timestamps.length);
    const retrySeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));

    const headers: Record<string, string> = {
      "RateLimit-Limit": String(effectiveMax),
      "RateLimit-Remaining": String(remaining),
      "RateLimit-Reset": String(Math.ceil((resetAt - now) / 1000)),
    };

    if (allowed) {
      return { allowed: true, headers };
    }

    return {
      allowed: false,
      headers: {
        ...headers,
        "Retry-After": String(retrySeconds),
      },
      retryAfterSeconds: retrySeconds,
      message: `Too many requests (${rule.name} limit). Try again in ${retrySeconds}s.`,
    };
  };
}
