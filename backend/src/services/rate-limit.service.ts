import type { IncomingMessage, ServerResponse } from "node:http";

import { hasAdminPayload, type TokenPayload, type TokenVerifier } from "./token-verifier";

export type RateLimitOptions = {
  enabled: boolean;
  windowMs: number;
  globalMax: number;
  authMax: number;
  writeMax: number;
  healthMax: number;
  trustProxy?: boolean;
  tokenVerifier?: TokenVerifier | null;
};

type Rule = {
  name: string;
  max: number;
};

const MAX_TRACKED_KEYS = 10_000;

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
  const rawUrl = (req as { originalUrl?: string }).originalUrl ?? req.url ?? "/";
  try {
    return new URL(rawUrl, "http://localhost").pathname;
  } catch {
    return rawUrl.split("?")[0];
  }
}

function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = req.headers["x-forwarded-for"];
    const raw = Array.isArray(forwarded)
      ? forwarded[forwarded.length - 1]
      : forwarded;
    const parts = raw
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const rightmost = parts && parts.length > 0 ? parts[parts.length - 1] : null;
    if (rightmost) return rightmost;
  }
  return req.socket.remoteAddress || "unknown";
}

function bearerToken(req: IncomingMessage): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const spaceIdx = header.indexOf(" ");
  if (spaceIdx <= 0) return null;
  const scheme = header.slice(0, spaceIdx);
  const token = header.slice(spaceIdx + 1).trim();
  return scheme.toLowerCase() === "bearer" && token ? token : null;
}

function subjectOf(
  req: IncomingMessage,
  verifiedUserId: string | null,
  trustProxy: boolean,
): string {
  return verifiedUserId ? `user:${verifiedUserId}` : `ip:${clientIp(req, trustProxy)}`;
}

export function classify(req: IncomingMessage, options: RateLimitOptions): Rule | null {
  const path = pathnameOf(req);
  const method = (req.method ?? "GET").toUpperCase();

  // CORS preflights are answered by the cors middleware with no DB work, but
  // every token-bearing request triggers one. Count them against the per-IP
  // global bucket instead of auth/write so preflights can't exhaust them.
  if (method === "OPTIONS") {
    return { name: "global", max: options.globalMax };
  }

  if (path.startsWith("/api/health") || path === "/health") {
    return { name: "health", max: options.healthMax };
  }
  if (
    path.startsWith("/api/auth/") ||
    path.startsWith("/api/presence/") ||
    path.startsWith("/api/admin/") ||
    path.startsWith("/api/security/pwned-range/") ||
    path.startsWith("/api/certifications/verify/")
  ) {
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
  const trustProxy = options.trustProxy ?? false;
  let lastCleanup = Date.now();

  function pruneExpired(now: number): void {
    lastCleanup = now;
    for (const [key, timestamps] of hits) {
      const fresh = timestamps.filter((time) => time > now - options.windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }

  function cleanup(now: number): void {
    if (now - lastCleanup < Math.max(options.windowMs, 60_000)) return;
    pruneExpired(now);
  }

  /** Returns true when the request may continue; otherwise sends a 429. */
  return async function rateLimit(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<boolean> {
    if (!options.enabled) return true;

    let verifiedUserId: string | null = null;
    let isAdminUser = false;
    const token = bearerToken(req);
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
    const rule = classify(req, options);
    if (!rule) return true;
    const effectiveMax = isAdminUser ? Math.max(rule.max * 4, 600) : rule.max;

    const key = `${rule.name}:${subjectOf(req, verifiedUserId, trustProxy)}`;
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

    res.setHeader("RateLimit-Limit", String(effectiveMax));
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

export type VerifiedRequestCache = WeakMap<IncomingMessage, Promise<TokenPayload>>;

export { HOP_BY_HOP_HEADERS };
