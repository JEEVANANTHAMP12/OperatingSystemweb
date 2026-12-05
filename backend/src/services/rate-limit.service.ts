import type { IncomingMessage, ServerResponse } from "node:http";

import { hasAdminPayload, type TokenVerifier } from "./token-verifier";

export type RateLimitOptions = {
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

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-connection",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
]);

function pathnameOf(req: IncomingMessage): string {
  try {
    return new URL(req.url ?? "/", "http://localhost").pathname;
  } catch {
    return (req.url ?? "/").split("?")[0];
  }
}

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-for"];
  const first = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded?.split(",")[0];
  return first?.trim() || req.socket.remoteAddress || "unknown";
}

function bearerToken(req: IncomingMessage): string | null {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7) : null;
}

/** Identify the caller without verifying the JWT — this is only a rate-limit key. */
function subjectOf(req: IncomingMessage): string {
  const token = bearerToken(req);
  if (token) {
    const parts = token.split(".");
    if (parts.length >= 2) {
      try {
        const payload = JSON.parse(
          Buffer.from(parts[1], "base64url").toString("utf8"),
        ) as { sub?: unknown };
        if (typeof payload.sub === "string" && payload.sub.length > 0) {
          return `user:${payload.sub}`;
        }
      } catch {
        // Fall through to IP-based limiting for malformed tokens.
      }
    }
  }
  return `ip:${clientIp(req)}`;
}

function classify(req: IncomingMessage, options: RateLimitOptions): Rule | null {
  const path = pathnameOf(req);
  const method = (req.method ?? "GET").toUpperCase();

  // Admin operations are intentionally unlimited.
  if (path.startsWith("/api/admin/")) return null;
  if (path.startsWith("/api/health")) {
    return { name: "health", max: options.healthMax };
  }
  if (path.startsWith("/api/auth/") || path.startsWith("/api/presence/")) {
    return { name: "auth", max: options.authMax };
  }
  if (
    path.includes("/attempt") ||
    (["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
      !path.startsWith("/api/progress/"))
  ) {
    return { name: "write", max: options.writeMax };
  }
  if (path.startsWith("/api/progress/") && method === "PUT") {
    return { name: "write", max: options.writeMax };
  }
  return { name: "global", max: options.globalMax };
}

/**
 * Small in-process sliding-window limiter. It runs in the load-balancer
 * process, so one bucket is shared by every Express worker.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const hits = new Map<string, number[]>();
  let lastCleanup = Date.now();

  function cleanup(now: number): void {
    if (now - lastCleanup < Math.max(options.windowMs, 60_000)) return;
    lastCleanup = now;
    for (const [key, timestamps] of hits) {
      const fresh = timestamps.filter((time) => time > now - options.windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }

  /** Returns true when the request may continue; otherwise sends a 429. */
  return async function rateLimit(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<boolean> {
    if (!options.enabled) return true;

    // Verified admins bypass all rate limits.
    const token = bearerToken(req);
    if (token && options.tokenVerifier?.isConfigured) {
      try {
        if (hasAdminPayload(await options.tokenVerifier.verify(token))) {
          return true;
        }
      } catch {
        // Invalid tokens fall through to normal (stricter) limits.
      }
    }

    const now = Date.now();
    cleanup(now);
    const rule = classify(req, options);
    if (!rule) return true;

    const key = `${rule.name}:${subjectOf(req)}`;
    const windowStart = now - options.windowMs;
    const timestamps = (hits.get(key) ?? []).filter((time) => time > windowStart);
    const allowed = timestamps.length < rule.max;

    if (allowed) timestamps.push(now);
    hits.set(key, timestamps);

    const resetAt = (timestamps[0] ?? now) + options.windowMs;
    const remaining = Math.max(0, rule.max - timestamps.length);
    const retrySeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));

    res.setHeader("RateLimit-Limit", String(rule.max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil((resetAt - now) / 1000)));

    if (allowed) return true;

    res.statusCode = 429;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Retry-After", String(retrySeconds));
    res.end(
      JSON.stringify({
        message: `Too many requests (${rule.name} limit). Try again in ${retrySeconds}s.`,
      }),
    );
    return false;
  };
}

export { HOP_BY_HOP_HEADERS };
