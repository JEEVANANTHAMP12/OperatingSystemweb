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

export type EdgeRateLimitBindings = {
  global?: RateLimit;
  auth?: RateLimit;
  write?: RateLimit;
  health?: RateLimit;
};

type RuleName = "global" | "auth" | "write" | "health";

type Rule = {
  name: RuleName;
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
    pathname.startsWith("/api/security/") ||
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
 * Edge-enforced rate limiter using Cloudflare Workers native `ratelimits`
 * bindings (`RL_GLOBAL`, `RL_AUTH`, `RL_WRITE`, `RL_HEALTH`) in production,
 * with a sliding-window per-isolate fallback when running in unit tests where
 * bindings are absent.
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
    bindings?: EdgeRateLimitBindings,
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

    const rule = classifyRequest(request.method, pathname, options);
    const subject = verifiedUserId
      ? `user:${verifiedUserId}`
      : `ip:${getClientIp(request)}`;
    const key = `${rule.name}:${subject}`;

    // Prefer Cloudflare native edge rate-limit bindings when attached.
    // Verified admins bypass the stricter non-global buckets and use RL_GLOBAL
    // so dashboard polling doesn't trip auth/write limits.
    const selectedBinding =
      isAdminUser && bindings?.global
        ? bindings.global
        : bindings?.[rule.name];

    if (selectedBinding) {
      const effectiveMax = isAdminUser ? options.globalMax : rule.max;
      const { success } = await selectedBinding.limit({ key });
      const headers: Record<string, string> = {
        "RateLimit-Limit": String(effectiveMax),
        "RateLimit-Reset": "60",
      };
      if (success) {
        return { allowed: true, headers };
      }
      return {
        allowed: false,
        headers: {
          ...headers,
          "RateLimit-Remaining": "0",
          "Retry-After": "60",
        },
        retryAfterSeconds: 60,
        message: `Too many requests (${rule.name} limit). Try again in 60s.`,
      };
    }

    const now = Date.now();
    cleanup(now);
    const effectiveMax = isAdminUser ? Math.max(rule.max * 4, 600) : rule.max;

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
