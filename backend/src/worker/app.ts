import { Hono, type Context, type MiddlewareHandler } from "hono";
import { setCookie } from "hono/cookie";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { ZodError, type ZodType } from "zod";

import { createChallengeAttemptLimiter } from "../lib/domain";
import { logger } from "../lib/logger";
import { hasAdminRole } from "../middleware/admin";
import {
  adminSendEmailSchema,
  adminTestEmailSchema,
  adminUserIdParamsSchema,
  adminUsersQuerySchema,
  setUserRoleSchema,
} from "../schemas/admin.schema";
import {
  challengeIdParamsSchema,
  checkAndAwardBadgesSchema,
  createCertificationSchema,
  submitChallengeSchema,
  verifyCertificateParamsSchema,
} from "../schemas/challenges.schema";
import { cookieConsentSchema } from "../schemas/privacy.schema";
import { ServiceRoleConfigurationError } from "../services/supabase.service";
import {
  CookieConsentOwnershipError,
  type CookieConsentRecord,
} from "../services/privacy.service";
import {
  lessonIdParamsSchema,
  setProgressSchema,
  updateProfileSchema,
} from "../schemas/progress.schema";
import type { AuthenticatedUser } from "../types/entities";
import {
  getIsolateServices,
  type WorkerEnv,
  type WorkerServices,
} from "./context";

const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._-]{8,64}$/;
const MAX_JSON_BODY_BYTES = 256 * 1024;
const ADMIN_ROLE_CACHE_TTL_MS = 60_000;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const HEALTH_PATHS = new Set(["/health", "/api/health"]);
const PWNED_PREFIX_RE = /^[0-9A-Fa-f]{5}$/;
const HEALTH_CACHE_TTL_MS = 15_000;

type Variables = {
  services: WorkerServices;
  requestId: string;
  user?: AuthenticatedUser;
  errorMessage?: string;
};

type AppEnv = {
  Bindings: WorkerEnv;
  Variables: Variables;
};

type AppContext = Context<AppEnv>;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function scheduleBackground(c: AppContext, task: Promise<unknown>): void {
  const safe = task.catch((err) => {
    logger.warn("worker.background_task_failed", {
      requestId: c.var.requestId,
      error: errorMessage(err, "Unknown error"),
    });
  });

  try {
    c.executionCtx.waitUntil(safe);
  } catch {
    // Running outside a Workers ExecutionContext (e.g., direct app.request tests).
  }
}

function extractBearerToken(c: AppContext): string | null {
  const header = c.req.header("authorization");
  if (!header) return null;
  const spaceIdx = header.indexOf(" ");
  if (spaceIdx <= 0) return null;
  const scheme = header.slice(0, spaceIdx);
  const value = header.slice(spaceIdx + 1).trim();
  return scheme.toLowerCase() === "bearer" && value ? value : null;
}

async function parseJsonWithLimit(
  c: AppContext,
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: c.json({ message: "Request body is too large." }, 413),
    };
  }

  const reader = c.req.raw.body?.getReader();
  if (!reader) {
    return { ok: true, data: undefined };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_JSON_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return {
        ok: false,
        response: c.json({ message: "Request body is too large." }, 413),
      };
    }
    chunks.push(value);
  }

  if (total === 0) {
    return { ok: true, data: undefined };
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder().decode(combined);
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      response: c.json({ message: "The request could not be processed." }, 400),
    };
  }
}

function validationErrorResponse(c: AppContext, error: unknown): Response {
  if (error instanceof ZodError) {
    return c.json(
      {
        message: "Validation error.",
        fieldErrors: error.flatten().fieldErrors,
      },
      400,
    );
  }
  return c.json({ message: "Validation error." }, 400);
}

async function parseValidatedBody<T>(
  c: AppContext,
  schema: ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const parsedBody = await parseJsonWithLimit(c);
  if (!parsedBody.ok) return parsedBody;

  const result = schema.safeParse(parsedBody.data);
  if (!result.success) {
    return { ok: false, response: validationErrorResponse(c, result.error) };
  }
  return { ok: true, data: result.data };
}

function parseValidatedParams<T>(
  c: AppContext,
  schema: ZodType<T>,
  params: Record<string, string>,
): { ok: true; data: T } | { ok: false; response: Response } {
  const result = schema.safeParse(params);
  if (!result.success) {
    return { ok: false, response: validationErrorResponse(c, result.error) };
  }
  return { ok: true, data: result.data };
}

function parseValidatedQuery<T>(
  c: AppContext,
  schema: ZodType<T>,
  query: Record<string, string>,
): { ok: true; data: T } | { ok: false; response: Response } {
  const result = schema.safeParse(query);
  if (!result.success) {
    return { ok: false, response: validationErrorResponse(c, result.error) };
  }
  return { ok: true, data: result.data };
}

function buildAuthMiddleware(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const { tokenVerifier, presence } = c.var.services;
    if (!tokenVerifier.isConfigured) {
      return c.json(
        {
          message:
            "Authentication is not configured. Set SUPABASE_URL and/or SUPABASE_JWT_SECRET on the API.",
        },
        503,
      );
    }

    const token = extractBearerToken(c);
    const clientIp =
      c.req.header("cf-connecting-ip") ??
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";

    if (!token) {
      logger.warn("auth.missing_token", {
        requestId: c.var.requestId,
        method: c.req.method,
        path: c.req.path,
        clientIp,
      });
      return c.json({ message: "Missing bearer token." }, 401);
    }

    try {
      const payload = await tokenVerifier.verify(token);
      if (!payload.sub || typeof payload.sub !== "string") {
        logger.warn("auth.missing_sub", {
          requestId: c.var.requestId,
          method: c.req.method,
          path: c.req.path,
          clientIp,
        });
        return c.json({ message: "Token is missing a subject." }, 401);
      }

      const user: AuthenticatedUser = {
        id: payload.sub,
        email: typeof payload.email === "string" ? payload.email : null,
        role: typeof payload.role === "string" ? payload.role : null,
        userMetadata: payload.user_metadata ?? {},
        appMetadata: payload.app_metadata ?? {},
        token,
      };
      c.set("user", user);

      try {
        presence.touch(user);
      } catch {
        // Presence tracking must never block authentication.
      }

      await next();
    } catch {
      logger.warn("auth.invalid_token", {
        requestId: c.var.requestId,
        method: c.req.method,
        path: c.req.path,
        clientIp,
      });
      return c.json({ message: "Invalid or expired token." }, 401);
    }
  };
}

function invalidateAdminCache(services: WorkerServices, userId: string): void {
  services.adminRoleCache.delete(userId);
  services.adminRoleInflight.delete(userId);
}

function buildAdminMiddleware(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.var.user;
    if (!user || !hasAdminRole(user)) {
      return c.json({ message: "Admin access is required." }, 403);
    }

    const { supabase, adminRoleCache, adminRoleInflight } = c.var.services;
    if (!supabase.isAdminConfigured) {
      if (c.var.services.config.environment === "production") {
        return c.json({ message: "Unable to verify admin privileges." }, 503);
      }
      await next();
      return;
    }

    const now = Date.now();
    const cached = adminRoleCache.get(user.id);
    if (cached && cached.expiresAt > now) {
      if (!cached.isAdmin) {
        return c.json({ message: "Admin access is required." }, 403);
      }
      await next();
      return;
    }

    let pending = adminRoleInflight.get(user.id);
    if (!pending) {
      pending = (async () => {
        try {
          const { data, error } = await supabase
            .getAdminClient()
            .auth.admin.getUserById(user.id);

          if (error) {
            const status = (error as { status?: number }).status;
            if (status === 404) return { status: "not_found" as const };
            return { status: "unavailable" as const };
          }
          if (!data.user) return { status: "not_found" as const };

          const liveAdmin = hasAdminRole({
            id: data.user.id,
            email: data.user.email ?? null,
            role: data.user.role ?? null,
            userMetadata: data.user.user_metadata ?? {},
            appMetadata: data.user.app_metadata ?? {},
            token: "",
          });

          adminRoleCache.set(user.id, {
            isAdmin: liveAdmin,
            expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS,
          });
          return { status: "ok" as const, isAdmin: liveAdmin };
        } catch {
          return { status: "unavailable" as const };
        } finally {
          adminRoleInflight.delete(user.id);
        }
      })();
      adminRoleInflight.set(user.id, pending);
    }

    const result = await pending;
    if (result.status === "not_found") {
      return c.json({ message: "Admin access is required." }, 403);
    }
    if (result.status === "unavailable") {
      return c.json({ message: "Unable to verify admin privileges." }, 503);
    }
    if (!result.isAdmin) {
      return c.json({ message: "Admin access is required." }, 403);
    }

    await next();
  };
}

function isEmailNotConfiguredMessage(): string {
  return "Email provider is not configured on the backend. Set EMAIL_WEBHOOK_URL and EMAIL_WEBHOOK_SECRET (or RESEND_API_KEY and RESEND_FROM_EMAIL).";
}

export function createWorkerApp(options?: {
  resolveServices?: (env: WorkerEnv) => WorkerServices;
}): Hono<AppEnv> {
  const resolveServices = options?.resolveServices ?? getIsolateServices;
  const app = new Hono<AppEnv>();

  const requireAuth = buildAuthMiddleware();
  const requireAdmin = buildAdminMiddleware();

  // Bind services per request without storing request state in module scope.
  app.use("*", async (c, next) => {
    const services = resolveServices(c.env);
    c.set("services", services);
    await next();
  });

  // Security headers and CORS run before rate limiting so 429s and redirects
  // stay CORS-readable with Retry-After and security headers.
  app.use(
    "*",
    secureHeaders({
      crossOriginResourcePolicy: "cross-origin",
      crossOriginOpenerPolicy: "same-origin",
      originAgentCluster: "?1",
      referrerPolicy: "no-referrer",
      strictTransportSecurity: "max-age=31536000; includeSubDomains",
      xContentTypeOptions: "nosniff",
      xDnsPrefetchControl: "off",
      xDownloadOptions: "noopen",
      xFrameOptions: "SAMEORIGIN",
      xPermittedCrossDomainPolicies: "none",
      xXssProtection: "0",
    }),
  );

  // Additional hardening headers matching Vercel frontend defaults.
  app.use("*", async (c, next) => {
    await next();
    c.res.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    if (!c.res.headers.has("Content-Security-Policy")) {
      c.res.headers.set(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors 'none'",
      );
    }
    const p = c.req.path;
    const isPrivate =
      p.startsWith("/api/auth") ||
      p.startsWith("/api/users") ||
      p.startsWith("/api/progress") ||
      p.startsWith("/api/dashboard") ||
      p.startsWith("/api/challenges/user") ||
      p.startsWith("/api/certifications") ||
      p.startsWith("/api/badges/user") ||
      p.startsWith("/api/presence") ||
      p.startsWith("/api/privacy") ||
      p.startsWith("/api/admin");
    if (isPrivate) {
      c.res.headers.set("Cache-Control", "no-store");
    } else if (
      c.req.method === "GET" &&
      c.res.status === 200 &&
      (p === "/api/modules" ||
        p.startsWith("/api/modules/") ||
        p === "/api/lessons" ||
        p.startsWith("/api/lessons/") ||
        p === "/api/challenges" ||
        p.startsWith("/api/challenges/lesson/") ||
        p === "/api/badges")
    ) {
      c.res.headers.set(
        "Cache-Control",
        "public, max-age=300, stale-while-revalidate=3600",
      );
    }
  });

  app.use(
    "*",
    cors({
      origin: (origin, c) => {
        const allowed = c.var.services.config.corsOrigins;
        if (origin && allowed.includes(origin)) return origin;
        return null;
      },
      // Bearer-token auth only — never send Access-Control-Allow-Credentials.
      maxAge: 600,
    }),
  );

  // Request ID + structured JSON logging (Workers Logs & admin system log).
  app.use("*", async (c, next) => {
    const incoming = c.req.header("x-request-id")?.trim();
    const requestId =
      incoming && SAFE_REQUEST_ID_RE.test(incoming)
        ? incoming
        : crypto.randomUUID();
    c.set("requestId", requestId);
    c.header("X-Request-Id", requestId);

    const startedAt = Date.now();
    await next();

    if (c.req.path.startsWith("/api")) {
      const durationMs = Date.now() - startedAt;
      const status = c.res.status;
      const user = c.var.user;
      const msg = status >= 400 ? (c.var.errorMessage ?? null) : null;
      const url = new URL(c.req.url);

      c.var.services.requestLogs.record({
        method: c.req.method,
        path: url.pathname,
        status,
        durationMs,
        userId: user?.id ?? null,
        email: user?.email ?? null,
        message: msg,
      });

      const logFields = {
        requestId,
        method: c.req.method,
        path: c.req.path,
        status,
        durationMs,
        userId: user?.id ?? null,
        ...(msg ? { error: msg } : {}),
      };

      if (status >= 500) {
        logger.error("api.request.error", logFields);
      } else if (status === 401 || status === 403) {
        logger.warn("api.request.denied", logFields);
      } else {
        logger.info("api.request", logFields);
      }
    }
  });

  // Rate limiting for /api routes and /health (native Cloudflare edge bindings when attached).
  const checkChallengeAttempt = createChallengeAttemptLimiter();
  const rateLimitMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
    const decision = await c.var.services.rateLimiter(c.req.raw, c.req.path, {
      global: c.env.RL_GLOBAL,
      auth: c.env.RL_AUTH,
      write: c.env.RL_WRITE,
      health: c.env.RL_HEALTH,
    });
    for (const [key, value] of Object.entries(decision.headers)) {
      c.header(key, value);
    }
    if (!decision.allowed) {
      return c.json({ message: decision.message ?? "Too many requests." }, 429);
    }
    await next();
  };
  app.use("/api/*", rateLimitMiddleware);
  app.use("/health", rateLimitMiddleware);

  // HTTPS enforcement for non-loopback non-health requests.
  app.use("*", async (c, next) => {
    const { forceHttps, allowedHosts } = c.var.services.config;
    if (!forceHttps) {
      await next();
      return;
    }

    const url = new URL(c.req.url);
    const normalizedPath = url.pathname.replace(/\/+$/, "") || "/";
    if (HEALTH_PATHS.has(normalizedPath)) {
      await next();
      return;
    }

    const forwardedProto = c.req
      .header("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    const isHttps =
      url.protocol === "https:" || forwardedProto === "https";
    if (isHttps) {
      await next();
      return;
    }

    const hostname = url.hostname.toLowerCase();
    const cfIp = c.req
      .header("cf-connecting-ip")
      ?.replace(/^::ffff:/i, "")
      .trim()
      .toLowerCase();
    const isLoopbackClient = !cfIp || cfIp === "127.0.0.1" || cfIp === "::1";
    if (LOOPBACK_HOSTS.has(hostname) && isLoopbackClient) {
      await next();
      return;
    }

    if (
      (c.req.method === "GET" || c.req.method === "HEAD") &&
      (allowedHosts.includes(hostname) ||
        allowedHosts.includes(url.host.toLowerCase()))
    ) {
      return c.redirect(`https://${url.host}${url.pathname}${url.search}`, 301);
    }

    c.header("Upgrade", "TLS/1.2");
    return c.json({ message: "HTTPS is required." }, 426);
  });

  // Health (public) — /health and /api/health
  // Cache the lightweight DB reachability probe briefly per isolate so bursts
  // cannot exhaust Supabase quotas.
  let healthCache: {
    expiresAt: number;
    reachable: boolean;
    latencyMs: number;
  } | null = null;
  let healthInflight: Promise<{ reachable: boolean; latencyMs: number }> | null =
    null;

  const probeHealthDb = async (
    supabase: WorkerServices["supabase"],
  ): Promise<{ reachable: boolean; latencyMs: number }> => {
    const now = Date.now();
    if (healthCache && healthCache.expiresAt > now) {
      return {
        reachable: healthCache.reachable,
        latencyMs: healthCache.latencyMs,
      };
    }
    if (!supabase.isAdminConfigured) {
      return { reachable: false, latencyMs: 0 };
    }
    if (!healthInflight) {
      healthInflight = (async () => {
        const startedAt = Date.now();
        let reachable = false;
        try {
          const { error } = await supabase
            .getAdminClient()
            .from("modules")
            .select("*", { count: "exact", head: true });
          reachable = !error;
        } catch {
          reachable = false;
        }
        const latencyMs = Date.now() - startedAt;
        healthCache = {
          expiresAt: Date.now() + HEALTH_CACHE_TTL_MS,
          reachable,
          latencyMs,
        };
        return { reachable, latencyMs };
      })().finally(() => {
        healthInflight = null;
      });
    }
    return healthInflight;
  };

  const handleHealth = async (c: AppContext) => {
    const { reachable, latencyMs } = await probeHealthDb(
      c.var.services.supabase,
    );

    return c.json({
      status: "ok",
      database: {
        reachable,
        latencyMs,
      },
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    });
  };
  app.get("/health", handleHealth);
  app.get("/api/health", handleHealth);

  // Public cached GitHub repository snapshot (avoids browser CORS / rate limits).
  const GITHUB_REPO = "JEEVANANTHAMP12/OperatingSystemweb";
  const GITHUB_OWNER = "JEEVANANTHAMP12";
  const GITHUB_CACHE_TTL_MS = 30 * 60 * 1000;
  type GithubLatestCommit = {
    sha: string;
    message: string;
    date: string;
    url: string;
  };
  let githubStatsCache: {
    expiresAt: number;
    data: {
      commits: number;
      stars: number;
      forks: number;
      isPublic: boolean;
      contributors: Array<{
        login: string;
        avatar_url: string;
        html_url: string;
        contributions: number;
        role: string;
        badge: string;
      }>;
      latestCommit: GithubLatestCommit | null;
      cachedAt: string;
      degraded: boolean;
    };
  } | null = null;

  app.get("/api/stats/github", async (c) => {
    const now = Date.now();
    if (githubStatsCache && githubStatsCache.expiresAt > now) {
      return c.json(githubStatsCache.data, 200, {
        "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
      });
    }

    const fallback: {
      commits: number;
      stars: number;
      forks: number;
      isPublic: boolean;
      contributors: Array<{
        login: string;
        avatar_url: string;
        html_url: string;
        contributions: number;
        role: string;
        badge: string;
      }>;
      latestCommit: GithubLatestCommit | null;
      cachedAt: string;
      degraded: boolean;
    } = {
      commits: 105,
      stars: 0,
      forks: 0,
      isPublic: true,
      contributors: [
        {
          login: GITHUB_OWNER,
          avatar_url: `https://github.com/${GITHUB_OWNER}.png?size=160`,
          html_url: `https://github.com/${GITHUB_OWNER}`,
          contributions: 1,
          role: "Repository Owner",
          badge: "Maintainer",
        },
      ],
      latestCommit: null,
      cachedAt: new Date(now).toISOString(),
      degraded: true,
    };

    try {
      const ghHeaders = {
        Accept: "application/vnd.github+json",
        "User-Agent": "OSLearn-API/1.0",
      };
      const [repoRes, commitsRes, contribRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
          headers: ghHeaders,
          signal: AbortSignal.timeout(5_000),
        }),
        fetch(`https://api.github.com/repos/${GITHUB_REPO}/commits?per_page=1`, {
          headers: ghHeaders,
          signal: AbortSignal.timeout(5_000),
        }),
        fetch(
          `https://api.github.com/repos/${GITHUB_REPO}/contributors?per_page=100`,
          {
            headers: ghHeaders,
            signal: AbortSignal.timeout(5_000),
          },
        ),
      ]);

      let commits = fallback.commits;
      let latestCommit: typeof fallback.latestCommit = null;
      if (commitsRes.ok) {
        const link = commitsRes.headers.get("Link") ?? "";
        const match = link.match(/[?&]page=(\d+)>;\s*rel="last"/i);
        if (match) {
          commits = Number.parseInt(match[1], 10);
        }
        const commitList = (await commitsRes.json()) as Array<{
          sha?: string;
          html_url?: string;
          commit?: { message?: string; author?: { date?: string } };
        }>;
        const first = Array.isArray(commitList) ? commitList[0] : undefined;
        if (first?.sha) {
          latestCommit = {
            sha: first.sha.slice(0, 7),
            message: (first.commit?.message ?? "").split("\n")[0],
            date: first.commit?.author?.date ?? "",
            url: first.html_url ?? `https://github.com/${GITHUB_REPO}`,
          };
        }
      }

      let stars = fallback.stars;
      let forks = fallback.forks;
      let isPublic = fallback.isPublic;
      if (repoRes.ok) {
        const repo = (await repoRes.json()) as {
          stargazers_count?: number;
          forks_count?: number;
          private?: boolean;
        };
        stars = repo.stargazers_count ?? stars;
        forks = repo.forks_count ?? forks;
        isPublic = !repo.private;
      }

      let contributors = fallback.contributors;
      if (contribRes.ok) {
        const list = (await contribRes.json()) as Array<{
          login?: string;
          avatar_url?: string;
          html_url?: string;
          contributions?: number;
        }>;
        if (Array.isArray(list) && list.length > 0) {
          contributors = list.map((entry) => {
            const login = entry.login ?? GITHUB_OWNER;
            const isOwner = login.toLowerCase() === GITHUB_OWNER.toLowerCase();
            const count = entry.contributions ?? 1;
            return {
              login,
              avatar_url:
                entry.avatar_url || `https://github.com/${login}.png?size=160`,
              html_url: entry.html_url ?? `https://github.com/${login}`,
              contributions: count,
              role: isOwner
                ? "Repository Owner"
                : `${count} ${count === 1 ? "contribution" : "contributions"}`,
              badge: isOwner ? "Maintainer" : "Contributor",
            };
          });
        }
      }

      const anyOk = repoRes.ok || commitsRes.ok || contribRes.ok;
      const payload = {
        commits,
        stars,
        forks,
        isPublic,
        contributors,
        latestCommit,
        cachedAt: new Date(now).toISOString(),
        degraded: !anyOk,
      };
      if (anyOk) {
        githubStatsCache = { expiresAt: now + GITHUB_CACHE_TTL_MS, data: payload };
      }
      return c.json(payload, 200, {
        "Cache-Control": anyOk
          ? "public, max-age=900, stale-while-revalidate=3600"
          : "public, max-age=60",
      });
    } catch {
      return c.json(githubStatsCache?.data ?? fallback, 200, {
        "Cache-Control": "public, max-age=60",
      });
    }
  });

  // Public k-anonymity password breach range proxy (free HIBP replacement).
  // Only a 5-character SHA-1 prefix is accepted; raw passwords never leave the browser.
  app.get("/api/security/pwned-range/:prefix", async (c) => {
    const rawPrefix = c.req.param("prefix");
    if (!PWNED_PREFIX_RE.test(rawPrefix)) {
      return c.json({ message: "Invalid hash prefix." }, 400);
    }

    const prefix = rawPrefix.toUpperCase();
    try {
      const upstream = await fetch(
        `https://api.pwnedpasswords.com/range/${prefix}`,
        {
          headers: {
            "Add-Padding": "true",
            "User-Agent": "OS-Learn-Password-Check/1.0",
          },
          signal: AbortSignal.timeout(5_000),
        },
      );
      if (!upstream.ok) {
        logger.warn("security.pwned_upstream_error", {
          requestId: c.var.requestId,
          status: upstream.status,
        });
        return c.json({ message: "Password breach check unavailable." }, 502);
      }

      const body = await upstream.text();
      return c.text(body, 200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      });
    } catch (err) {
      logger.warn("security.pwned_fetch_failed", {
        requestId: c.var.requestId,
        error: errorMessage(err, "Unknown error"),
      });
      return c.json({ message: "Password breach check unavailable." }, 503);
    }
  });

  // Auth (protected) — /api/auth/me
  app.get("/api/auth/me", requireAuth, (c) => {
    const user = c.var.user!;
    return c.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        userMetadata: user.userMetadata,
        appMetadata: user.appMetadata,
      },
    });
  });

  // Users (protected) — /api/users/*
  app.get("/api/users/me", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const profile = await c.var.services.users.getProfile(user.id, user.token);
      return c.json(profile);
    } catch (error) {
      if (error instanceof Error && error.message === "Profile not found.") {
        return c.json({ message: "Profile not found." }, 404);
      }
      return c.json({ message: "Failed to load profile." }, 500);
    }
  });

  app.patch("/api/users/me", requireAuth, async (c) => {
    const validated = await parseValidatedBody(c, updateProfileSchema);
    if (!validated.ok) return validated.response;

    const user = c.var.user!;
    try {
      const profile = await c.var.services.users.updateProfile(
        user.id,
        user.token,
        validated.data,
      );
      return c.json(profile);
    } catch (error) {
      if (error instanceof Error && error.message === "Profile not found.") {
        return c.json({ message: "Profile not found." }, 404);
      }
      return c.json({ message: "Failed to update profile." }, 500);
    }
  });

  app.post("/api/users/me/welcome", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const result = await c.var.services.onboardingEmails.ensureWelcomeEmail(user);
      return c.json(result);
    } catch {
      return c.json({ sent: false });
    }
  });

  // Modules (public GET) — /api/modules
  app.get("/api/modules", (c) => {
    return c.json(c.var.services.modules.findAll());
  });

  app.get("/api/modules/:id", (c) => {
    try {
      return c.json(c.var.services.modules.findOne(c.req.param("id")));
    } catch {
      return c.json({ message: "Module not found." }, 404);
    }
  });

  // Lessons (public GET) — /api/lessons
  app.get("/api/lessons", (c) => {
    const moduleId = c.req.query("moduleId") || undefined;
    return c.json(c.var.services.lessons.findAll(moduleId));
  });

  app.get("/api/lessons/:slug", (c) => {
    try {
      return c.json(c.var.services.lessons.findBySlug(c.req.param("slug")));
    } catch {
      return c.json({ message: "Lesson not found." }, 404);
    }
  });

  // Progress (protected) — /api/progress
  app.get("/api/progress", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const records = await c.var.services.progress.list(user.id, user.token);
      return c.json({ progress: records });
    } catch (error) {
      c.set("errorMessage", errorMessage(error, "Failed to load progress."));
      return c.json({ message: "Failed to load progress." }, 500);
    }
  });

  app.put("/api/progress/:lessonId", requireAuth, async (c) => {
    const validatedParams = parseValidatedParams(c, lessonIdParamsSchema, {
      lessonId: c.req.param("lessonId"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    const validatedBody = await parseValidatedBody(c, setProgressSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const user = c.var.user!;
    const { progress, dashboard, certifications, badges, onboardingEmails } =
      c.var.services;

    try {
      const { record, dbLessonId, lessonTitle } = await progress.setCompleted(
        user.id,
        user.token,
        validatedParams.data.lessonId,
        validatedBody.data.completed,
      );

      let newlyIssuedCertification = null;
      let newlyAwardedBadges: unknown[] = [];

      if (validatedBody.data.completed) {
        newlyIssuedCertification = await certifications
          .issueIfEligibleForLesson(user.id, user.token, dbLessonId)
          .catch(() => null);
        newlyAwardedBadges = await badges
          .checkAndAwardForUser(user.id, user.token)
          .catch(() => []);
        scheduleBackground(
          c,
          onboardingEmails.notifyProgressStarted(user, {
            activityTitle: lessonTitle,
            kind: "lesson",
          }),
        );
      }

      const freshDashboard = await dashboard
        .getForUser(user.id, user.token)
        .catch(() => null);
      const summary = freshDashboard
        ? {
            lessonsCompleted: freshDashboard.stats.lessonsCompleted,
            lessonsTotal: freshDashboard.stats.lessonsTotal,
            completionPct:
              freshDashboard.stats.lessonsTotal > 0
                ? Math.round(
                    (freshDashboard.stats.lessonsCompleted /
                      freshDashboard.stats.lessonsTotal) *
                      100,
                  )
                : 0,
            xpEarned: freshDashboard.stats.xpEarned,
            streakDays: freshDashboard.stats.streakDays,
            challengesCompleted: freshDashboard.stats.challengesCompleted,
          }
        : null;

      return c.json({
        progress: record,
        newlyIssuedCertification,
        newlyAwardedBadges,
        summary,
      });
    } catch (error) {
      const msg = errorMessage(error, "");
      if (msg === "Lesson not found.") {
        return c.json({ message: "Lesson not found." }, 404);
      }
      c.set("errorMessage", msg || "Failed to update progress.");
      if (error instanceof ServiceRoleConfigurationError) {
        return c.json(
          {
            message:
              "Progress writes are unavailable until server-side database access is configured.",
          },
          503,
        );
      }
      return c.json({ message: "Failed to update progress." }, 500);
    }
  });

  // Learner dashboard (protected) — /api/dashboard
  app.get("/api/dashboard", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const data = await c.var.services.dashboard.getForUser(user.id, user.token);
      return c.json(data);
    } catch (error) {
      c.set("errorMessage", errorMessage(error, "Failed to load dashboard."));
      return c.json({ message: "Failed to load dashboard." }, 500);
    }
  });

  // Challenges (public GET, protected for user progress & attempts)
  app.get("/api/challenges", async (c) => {
    try {
      const moduleId = c.req.query("moduleId") || undefined;
      return c.json(await c.var.services.challenges.findPublicAll(moduleId));
    } catch {
      return c.json({ message: "Failed to load challenges." }, 500);
    }
  });

  app.get("/api/challenges/user/progress", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const rows = await c.var.services.challenges.findUserProgress(
        user.id,
        user.token,
      );
      return c.json({ progress: rows });
    } catch (error) {
      c.set(
        "errorMessage",
        errorMessage(error, "Failed to load challenge progress."),
      );
      return c.json({ message: "Failed to load challenge progress." }, 500);
    }
  });

  app.get("/api/challenges/lesson/:lessonId", async (c) => {
    try {
      return c.json(
        await c.var.services.challenges.findPublicByLesson(
          c.req.param("lessonId"),
        ),
      );
    } catch {
      return c.json({ message: "Failed to load lesson challenges." }, 500);
    }
  });

  app.get("/api/challenges/:id", async (c) => {
    const validatedParams = parseValidatedParams(c, challengeIdParamsSchema, {
      id: c.req.param("id"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    try {
      return c.json(
        await c.var.services.challenges.findPublicOne(validatedParams.data.id),
      );
    } catch (error) {
      if (error instanceof Error && error.message === "Challenge not found.") {
        return c.json({ message: "Challenge not found." }, 404);
      }
      return c.json({ message: "Failed to load challenge." }, 500);
    }
  });

  app.post("/api/challenges/:id/attempt", requireAuth, async (c) => {
    const validatedParams = parseValidatedParams(c, challengeIdParamsSchema, {
      id: c.req.param("id"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    const validatedBody = await parseValidatedBody(c, submitChallengeSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const user = c.var.user!;
    const attemptLimit = checkChallengeAttempt(
      `${user.id}:${validatedParams.data.id.toLowerCase()}`,
    );
    if (!attemptLimit.allowed) {
      c.header("Retry-After", String(attemptLimit.retryAfterSeconds));
      return c.json(
        {
          message: `Too many attempts for this challenge. Try again in ${attemptLimit.retryAfterSeconds}s.`,
        },
        429,
      );
    }

    const { challenges, badges, onboardingEmails } = c.var.services;

    try {
      const result = await challenges.submitAttempt({
        userId: user.id,
        accessToken: user.token,
        challengeIdOrSlug: validatedParams.data.id,
        answer: validatedBody.data.answer,
        timeSpent: validatedBody.data.timeSpent,
      });

      let newlyAwardedBadges: unknown[] = [];
      if (result.isNewCompletion) {
        newlyAwardedBadges = await badges
          .checkAndAwardForUser(user.id, user.token)
          .catch(() => []);
        scheduleBackground(
          c,
          onboardingEmails.notifyProgressStarted(user, {
            activityTitle: result.challengeTitle,
            kind: "challenge",
          }),
        );
      }

      return c.json({
        challengeId: result.challengeId,
        correct: result.correct,
        completed: result.completed,
        attempts: result.progress.attempts,
        xpEarned: result.xpEarned,
        isNewCompletion: result.isNewCompletion,
        newlyAwardedBadges,
        message: result.correct
          ? "Challenge completed successfully!"
          : "Keep trying. Review the lesson and attempt again.",
      });
    } catch (error) {
      const msg = errorMessage(error, "");
      if (msg === "Challenge not found.") {
        return c.json({ message: "Challenge not found." }, 404);
      }
      c.set("errorMessage", msg || "Failed to submit challenge attempt.");
      if (error instanceof ServiceRoleConfigurationError) {
        return c.json(
          {
            message:
              "Challenge writes are unavailable until server-side database access is configured.",
          },
          503,
        );
      }
      return c.json({ message: "Failed to submit challenge attempt." }, 500);
    }
  });

  // Certifications (protected, except public verify)
  app.get("/api/certifications", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      const certs = await c.var.services.certifications.findAllByUser(
        user.id,
        user.token,
      );
      return c.json({ certifications: certs });
    } catch {
      return c.json({ message: "Failed to load certifications." }, 500);
    }
  });

  app.get("/api/certifications/verify/:code", async (c) => {
    const validatedParams = parseValidatedParams(
      c,
      verifyCertificateParamsSchema,
      { code: c.req.param("code") },
    );
    if (!validatedParams.ok) return validatedParams.response;

    try {
      const cert = await c.var.services.certifications.findOne(
        validatedParams.data.code,
      );
      if (!cert) {
        return c.json({ message: "Certificate not found." }, 404);
      }
      return c.json({ valid: true, certification: cert });
    } catch {
      return c.json({ message: "Failed to verify certificate." }, 500);
    }
  });

  app.post("/api/certifications", requireAuth, async (c) => {
    const validatedBody = await parseValidatedBody(c, createCertificationSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const user = c.var.user!;
    const { certifications, badges } = c.var.services;

    try {
      const result = await certifications.issueForModule({
        userId: user.id,
        accessToken: user.token,
        moduleIdOrSlug: validatedBody.data.moduleId,
      });

      if (result.created) {
        await badges
          .checkAndAwardForUser(user.id, user.token)
          .catch(() => []);
      }

      return c.json(result.certification, result.created ? 201 : 200);
    } catch (error) {
      const msg = errorMessage(error, "");
      if (msg.includes("not found")) {
        return c.json({ message: msg }, 404);
      }
      if (msg.includes("Complete every lesson")) {
        return c.json({ message: msg }, 403);
      }
      return c.json({ message: "Failed to create certification." }, 500);
    }
  });

  // Badges (public GET, protected for user badges and check-and-award)
  app.get("/api/badges", async (c) => {
    try {
      return c.json({ badges: await c.var.services.badges.findAll() });
    } catch {
      return c.json({ message: "Failed to load badges." }, 500);
    }
  });

  app.get("/api/badges/user", requireAuth, async (c) => {
    const user = c.var.user!;
    try {
      return c.json({
        badges: await c.var.services.badges.findUserBadges(user.id, user.token),
      });
    } catch {
      return c.json({ message: "Failed to load badges." }, 500);
    }
  });

  app.post("/api/badges/check-and-award", requireAuth, async (c) => {
    const validatedBody = await parseValidatedBody(c, checkAndAwardBadgesSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const user = c.var.user!;
    try {
      return c.json({
        awarded: await c.var.services.badges.checkAndAwardForUser(
          user.id,
          user.token,
        ),
      });
    } catch {
      return c.json({ message: "Failed to check badges." }, 500);
    }
  });

  // Presence heartbeat (protected)
  app.post("/api/presence/heartbeat", requireAuth, (c) => {
    const user = c.var.user!;
    const entry = c.var.services.presence.touch(user);
    return c.json({
      ok: true,
      userId: entry.id,
      lastSeenAt: entry.lastSeenAt,
    });
  });

  // Privacy & cookie consent collection (public + optional bearer token)
  app.post("/api/privacy/cookie-consent", async (c) => {
    const validatedBody = await parseValidatedBody(c, cookieConsentSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const { cookieConsents, tokenVerifier } = c.var.services;
    let userId: string | null = null;
    let userEmail: string | null = null;

    const token = extractBearerToken(c);
    if (token && tokenVerifier.isConfigured) {
      try {
        const verified = await tokenVerifier.verify(token);
        userId = typeof verified.sub === "string" ? verified.sub : null;
        userEmail =
          typeof verified.email === "string" ? verified.email : null;
      } catch {
        // Consent collection still succeeds for anonymous/expired callers.
      }
    }

    let record: CookieConsentRecord;
    try {
      record = await cookieConsents.recordConsent(validatedBody.data, {
        userId,
        userEmail,
      });
    } catch (error) {
      if (error instanceof CookieConsentOwnershipError) {
        return c.json({ message: error.message }, 403);
      }
      c.set("errorMessage", errorMessage(error, "Failed to persist cookie consent."));
      return c.json({ message: "Cookie consent could not be persisted." }, 503);
    }

    const url = new URL(c.req.url);
    const forwardedProto = c.req
      .header("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    const isSecure = url.protocol === "https:" || forwardedProto === "https";

    setCookie(
      c,
      "os_learn_cookie_consent",
      JSON.stringify({
        v: record.policyVersion,
        essential: true,
        preferences: record.preferences,
        analytics: record.analytics,
        action: record.action,
        updatedAt: record.updatedAt,
      }),
      {
        maxAge: 365 * 24 * 60 * 60,
        path: "/",
        sameSite: "Lax",
        secure: isSecure,
        httpOnly: false,
      },
    );

    return c.json({ saved: true, record }, 201);
  });

  // Admin operations console (protected + admin only)
  app.use("/api/admin/*", requireAuth, requireAdmin);

  app.get("/api/admin/overview", async (c) => {
    try {
      return c.json(await c.var.services.admin.getOverview());
    } catch (error) {
      c.set("errorMessage", errorMessage(error, "Failed to load overview."));
      return c.json({ message: "Failed to load overview." }, 500);
    }
  });

  app.get("/api/admin/users", async (c) => {
    const validatedQuery = parseValidatedQuery(c, adminUsersQuerySchema, {
      ...(c.req.query("search") !== undefined
        ? { search: c.req.query("search")! }
        : {}),
      ...(c.req.query("page") !== undefined
        ? { page: c.req.query("page")! }
        : {}),
      ...(c.req.query("perPage") !== undefined
        ? { perPage: c.req.query("perPage")! }
        : {}),
    });
    if (!validatedQuery.ok) return validatedQuery.response;

    try {
      return c.json(
        await c.var.services.admin.getUsers({
          search: validatedQuery.data.search,
          page: validatedQuery.data.page,
          perPage: validatedQuery.data.perPage,
        }),
      );
    } catch (error) {
      c.set("errorMessage", errorMessage(error, "Failed to load users."));
      return c.json({ message: "Failed to load users." }, 500);
    }
  });

  app.patch("/api/admin/users/:id/role", async (c) => {
    const validatedParams = parseValidatedParams(c, adminUserIdParamsSchema, {
      id: c.req.param("id"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    const validatedBody = await parseValidatedBody(c, setUserRoleSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const actorId = c.var.user?.id;
    if (!actorId) {
      return c.json({ message: "Missing bearer token." }, 401);
    }

    try {
      const targetUserId = validatedParams.data.id;
      const result = await c.var.services.admin.setUserRole(
        actorId,
        targetUserId,
        validatedBody.data.role === "admin",
      );
      invalidateAdminCache(c.var.services, targetUserId);
      return c.json(result);
    } catch (error) {
      const msg = errorMessage(error, "Failed to update user role.");
      const status = msg.includes("your own admin")
        ? 400
        : msg.includes("not found")
          ? 404
          : 500;
      if (status === 500) {
        c.set("errorMessage", msg);
      }
      return c.json(
        {
          message:
            status === 400
              ? msg
              : status === 404
                ? "User not found."
                : "Failed to update user role.",
        },
        status,
      );
    }
  });

  app.get("/api/admin/analytics", async (c) => {
    try {
      return c.json(await c.var.services.admin.getAnalytics());
    } catch (error) {
      c.set("errorMessage", errorMessage(error, "Failed to load analytics."));
      return c.json({ message: "Failed to load analytics." }, 500);
    }
  });

  app.get("/api/admin/system", async (c) => {
    try {
      return c.json(await c.var.services.admin.getSystem());
    } catch (error) {
      c.set(
        "errorMessage",
        errorMessage(error, "Failed to load system status."),
      );
      return c.json({ message: "Failed to load system status." }, 500);
    }
  });

  app.get("/api/admin/emails", async (c) => {
    try {
      const data = await c.var.services.admin.getEmailUsers();
      const smtp = c.var.services.emailService.getSmtpStatus();
      return c.json({ smtp, ...data });
    } catch (error) {
      c.set(
        "errorMessage",
        errorMessage(error, "Failed to load email settings."),
      );
      return c.json({ message: "Failed to load email settings." }, 500);
    }
  });

  app.post("/api/admin/emails/test", async (c) => {
    const validatedBody = await parseValidatedBody(c, adminTestEmailSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const { emailService } = c.var.services;
    if (!emailService.isConfigured) {
      return c.json({ message: isEmailNotConfiguredMessage() }, 400);
    }

    const to = validatedBody.data.to?.trim() || c.var.user?.email;
    if (!to) {
      return c.json({ message: "Recipient email is required." }, 400);
    }

    try {
      await emailService.verifyConnection();
      await emailService.sendCustomEmail({
        to,
        subject: "OS.learn Email Test",
        message:
          "Your OS.learn Cloudflare Workers email configuration is working properly and ready to deliver onboarding and admin emails.",
      });
      return c.json({ ok: true, to, message: `Test email sent to ${to}.` });
    } catch (error) {
      const msg = errorMessage(error, "Email test failed.");
      c.set("errorMessage", msg);
      return c.json({ message: msg }, 500);
    }
  });

  app.post("/api/admin/emails/send", async (c) => {
    const validatedBody = await parseValidatedBody(c, adminSendEmailSchema);
    if (!validatedBody.ok) return validatedBody.response;

    const { emailService, onboardingEmails, admin } = c.var.services;
    if (!emailService.isConfigured) {
      return c.json({ message: isEmailNotConfiguredMessage() }, 400);
    }

    const body = validatedBody.data;
    try {
      if (body.mode === "single") {
        if (!body.to) {
          return c.json({ message: "Recipient email is required." }, 400);
        }
        await emailService.sendCustomEmail({
          to: body.to,
          subject: body.subject,
          message: body.message,
        });
        return c.json({ sent: 1, failed: 0, errors: [] });
      }

      const { users } = await admin.getEmailUsers();
      const targets = users.filter((u) => {
        if (!u.email) return false;
        if (body.mode === "pending_welcome") {
          return !u.welcomeEmailSentAt && !u.isAdmin;
        }
        if (body.mode === "pending_progress") {
          return (
            !u.isAdmin &&
            !u.progressEmailSentAt &&
            (u.completedLessons > 0 || u.completedChallenges > 0)
          );
        }
        return !u.isAdmin;
      });

      let sent = 0;
      let failed = 0;
      let trackingFailed = 0;
      const errors: string[] = [];

      for (const target of targets) {
        try {
          if (body.mode === "pending_welcome") {
            const result = await onboardingEmails.sendWelcomeToUser({
              id: target.id,
              email: target.email!,
              fullName: target.fullName,
            });
            if (!result.trackingSaved) trackingFailed += 1;
          } else if (
            body.mode === "pending_progress" ||
            body.mode === "all_progress"
          ) {
            const result = await onboardingEmails.sendProgressToUser({
              id: target.id,
              email: target.email!,
              fullName: target.fullName,
              completedLessons: target.completedLessons,
              totalLessons: target.totalLessons,
              completedChallenges: target.completedChallenges,
              totalXp: target.totalXp,
            });
            if (!result.trackingSaved) trackingFailed += 1;
          } else {
            await emailService.sendCustomEmail({
              to: target.email!,
              subject: body.subject,
              message: body.message,
            });
          }
          sent += 1;
        } catch (err) {
          failed += 1;
          if (errors.length < 10) {
            errors.push(`${target.email}: ${errorMessage(err, "Failed")}`);
          }
        }
      }

      return c.json({ sent, failed, trackingFailed, errors });
    } catch (error) {
      const msg = errorMessage(error, "Failed to send emails.");
      c.set("errorMessage", msg);
      return c.json({ message: msg }, 500);
    }
  });

  app.post("/api/admin/emails/welcome/:id", async (c) => {
    const validatedParams = parseValidatedParams(c, adminUserIdParamsSchema, {
      id: c.req.param("id"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    const { emailService, onboardingEmails, admin } = c.var.services;
    if (!emailService.isConfigured) {
      return c.json({ message: isEmailNotConfiguredMessage() }, 400);
    }

    try {
      const { users } = await admin.getEmailUsers();
      const target = users.find((u) => u.id === validatedParams.data.id);
      if (!target || !target.email) {
        return c.json({ message: "User email not found." }, 404);
      }

      const result = await onboardingEmails.sendWelcomeToUser({
        id: target.id,
        email: target.email,
        fullName: target.fullName,
      });
      return c.json({ ...result, to: target.email });
    } catch (error) {
      const msg = errorMessage(error, "Failed to send welcome email.");
      c.set("errorMessage", msg);
      return c.json({ message: msg }, 500);
    }
  });

  app.post("/api/admin/emails/progress/:id", async (c) => {
    const validatedParams = parseValidatedParams(c, adminUserIdParamsSchema, {
      id: c.req.param("id"),
    });
    if (!validatedParams.ok) return validatedParams.response;

    const { emailService, onboardingEmails, admin } = c.var.services;
    if (!emailService.isConfigured) {
      return c.json({ message: isEmailNotConfiguredMessage() }, 400);
    }

    try {
      const { users } = await admin.getEmailUsers();
      const target = users.find((u) => u.id === validatedParams.data.id);
      if (!target || !target.email) {
        return c.json({ message: "User email not found." }, 404);
      }

      const result = await onboardingEmails.sendProgressToUser({
        id: target.id,
        email: target.email,
        fullName: target.fullName,
        completedLessons: target.completedLessons,
        totalLessons: target.totalLessons,
        completedChallenges: target.completedChallenges,
        totalXp: target.totalXp,
      });
      return c.json({ ...result, to: target.email });
    } catch (error) {
      const msg = errorMessage(error, "Failed to send progress email.");
      c.set("errorMessage", msg);
      return c.json({ message: msg }, 500);
    }
  });

  app.get("/api/admin/cookie-consents", async (c) => {
    try {
      return c.json(
        await c.var.services.cookieConsents.getCollectedConsents(),
      );
    } catch (error) {
      c.set(
        "errorMessage",
        errorMessage(error, "Failed to load cookie consent records."),
      );
      return c.json({ message: "Failed to load cookie consent records." }, 503);
    }
  });

  app.notFound((c) => {
    return c.json({ message: "Not found." }, 404);
  });

  app.onError((err, c) => {
    const msg = errorMessage(err, "Internal server error.");
    c.set("errorMessage", msg);
    logger.error("worker.unhandled_error", {
      requestId: c.var.requestId,
      method: c.req.method,
      path: c.req.path,
      error: msg,
    });
    return c.json({ message: "Internal server error." }, 500);
  });

  return app;
}
