import express, { type Application, type Router } from "express";
import cors from "cors";
import helmet from "helmet";

import { config } from "./config";
import { SupabaseService } from "./services/supabase.service";
import { ModulesService } from "./services/modules.service";
import { LessonsService } from "./services/lessons.service";
import { UsersService } from "./services/users.service";
import { ProgressService } from "./services/progress.service";
import { DashboardService } from "./services/dashboard.service";
import { ChallengesService } from "./services/challenges.service";
import { CertificationsService } from "./services/certifications.service";
import { BadgesService } from "./services/badges.service";
import { EmailService, OnboardingEmailService } from "./services/email.service";
import { createSmtpSender } from "./services/smtp-sender";
import { PresenceService } from "./services/presence.service";
import { CookieConsentService } from "./services/privacy.service";
import { AdminService } from "./services/admin.service";
import { RequestLogService } from "./services/request-log.service";
import { createCacheStore } from "./services/cache.service";
import { createRateLimiter } from "./services/rate-limit.service";
import { createTokenVerifier } from "./services/token-verifier";
import { requestIdMiddleware } from "./middleware/request-id";
import { requestLogger } from "./middleware/request-log";
import { enforceHttps } from "./middleware/https";
import {
  adminSendEmailSchema,
  adminTestEmailSchema,
  adminUserIdParamsSchema,
  adminUsersQuerySchema,
  setUserRoleSchema,
} from "./schemas/admin.schema";
import { createAuthMiddleware } from "./middleware/auth";
import { createAdminMiddleware } from "./middleware/admin";
import {
  validate,
  validateParams,
  validateQuery,
} from "./middleware/validate";
import {
  lessonIdParamsSchema,
  setProgressSchema,
  updateProfileSchema,
} from "./schemas/progress.schema";
import {
  challengeIdParamsSchema,
  submitChallengeSchema,
  checkAndAwardBadgesSchema,
  createCertificationSchema,
  verifyCertificateParamsSchema,
} from "./schemas/challenges.schema";
import { cookieConsentSchema } from "./schemas/privacy.schema";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { userRoutes } from "./routes/users";
import { moduleRoutes } from "./routes/modules";
import { lessonRoutes } from "./routes/lessons";
import { progressRoutes } from "./routes/progress";
import { dashboardRoutes } from "./routes/dashboard";
import { challengeRoutes, certificationRoutes } from "./routes/challenges";
import { badgeRoutes } from "./routes/badges";
import { adminRoutes } from "./routes/admin";
import { presenceRoutes } from "./routes/presence";
import { privacyRoutes } from "./routes/privacy";

type RouteDef = {
  method: "get" | "post" | "put" | "patch" | "delete";
  path: string;
  handler: express.RequestHandler;
};

const PWNED_PREFIX_RE = /^[0-9A-Fa-f]{5}$/;

function mountRoutes(
  router: Router,
  basePath: string,
  routes: RouteDef[],
  middleware: express.RequestHandler[] = [],
) {
  for (const route of routes) {
    const fullPath = basePath + route.path;
    const mw = [...middleware];
    (router as any)[route.method](fullPath, ...mw, route.handler);
  }
}

export type CreateAppOptions = {
  enableRateLimit?: boolean;
  forceHttps?: boolean;
  allowedHosts?: string[];
  trustProxy?: boolean;
  supabase?: SupabaseService;
  emailService?: EmailService;
  onboardingEmails?: OnboardingEmailService;
  warmAdmin?: boolean;
};

export function createApp(options: CreateAppOptions = {}): Application {
  const app = express();
  const trustProxy = options.trustProxy ?? config.trustProxy;

  app.set("trust proxy", trustProxy ? 1 : false);
  app.disable("x-powered-by");

  const sharedVerifier = createTokenVerifier({
    issuer: config.supabaseUrl
      ? `${config.supabaseUrl.replace(/\/$/, "")}/auth/v1`
      : null,
    secret: config.supabaseJwtSecret ?? null,
  });

  // Security headers and CORS run before the rate limiter so even blocked
  // (429) and redirect responses carry them — the frontend reads `Retry-After`
  // cross-origin to back off instead of seeing an opaque CORS failure.
  app.use(
    helmet({
      // The API only serves JSON; default helmet headers (HSTS, nosniff, frame
      // protection, etc.) are appropriate and add clickjacking/MIME protection.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(
    cors({
      origin: config.corsOrigins,
      // Authentication is Bearer-token only; this API never uses cookies, so
      // Access-Control-Allow-Credentials stays off to shrink the CSRF surface.
      // Preflights are cached by browsers for 10 minutes.
      maxAge: 600,
    }),
  );

  const enableRateLimit = options.enableRateLimit ?? config.rateLimit.enabled;
  if (enableRateLimit) {
    const limiter = createRateLimiter({
      ...config.rateLimit,
      enabled: true,
      trustProxy,
      tokenVerifier: sharedVerifier,
    });
    app.use("/api", (req, res, next) => {
      void limiter(req, res)
        .then((allowed) => {
          if (allowed) next();
        })
        .catch(next);
    });
  }

  if (options.forceHttps ?? config.forceHttps) {
    app.use(
      enforceHttps({
        allowedHosts: options.allowedHosts ?? config.allowedHosts,
        trustProxy,
      }),
    );
  }

  app.use(express.json({ limit: "256kb" }));

  const requestLogs = new RequestLogService();
  app.use(requestIdMiddleware);
  app.use(requestLogger(requestLogs));

  const cache = createCacheStore(500);
  const supabase = options.supabase ?? new SupabaseService();
  const modules = new ModulesService();
  const lessons = new LessonsService();
  const users = new UsersService(supabase);
  const progress = new ProgressService(supabase, lessons, cache);
  const dashboard = new DashboardService(supabase, cache);
  const challenges = new ChallengesService(supabase, cache);
  const certifications = new CertificationsService(supabase, lessons);
  const badges = new BadgesService(supabase);
  const smtpSender =
    process.env.NODE_ENV === "test" ? null : createSmtpSender(config.smtp);
  const emailService =
    options.emailService ??
    (process.env.NODE_ENV === "test"
      ? new EmailService({
          appUrl: config.appUrl,
          smtp: {
            host: null,
            port: 465,
            user: null,
            pass: null,
            fromEmail: null,
            fromName: "OS.learn",
          },
        })
      : new EmailService({
          appUrl: config.appUrl,
          smtp: config.smtp,
          sender: smtpSender?.sender,
          verify: smtpSender?.verify,
        }));
  const onboardingEmails =
    options.onboardingEmails ??
    new OnboardingEmailService(supabase, emailService);
  const presence = new PresenceService();
  const cookieConsents = new CookieConsentService(supabase);
  const admin = new AdminService(
    supabase,
    presence,
    modules,
    lessons,
    requestLogs,
  );

  // Prime the admin health snapshot in the background so the first dashboard
  // visit is instant.
  if (options.warmAdmin ?? process.env.NODE_ENV !== "test") {
    admin.warm();
  }

  const authMiddleware = createAuthMiddleware({
    verifier: sharedVerifier,
    onAuthenticated: (user) => {
      presence.touch(user);
    },
  });
  const adminGuard = createAdminMiddleware(supabase);

  // Health (public) — /health and /api/health
  mountRoutes(app, "", healthRoutes(supabase));
  mountRoutes(app, "/api", healthRoutes(supabase));

  app.get("/api/security/pwned-range/:prefix", async (req, res) => {
    const rawPrefix = req.params.prefix;
    if (!PWNED_PREFIX_RE.test(rawPrefix)) {
      res.status(400).json({ message: "Invalid hash prefix." });
      return;
    }

    try {
      const upstream = await fetch(
        `https://api.pwnedpasswords.com/range/${rawPrefix.toUpperCase()}`,
        {
          headers: {
            "Add-Padding": "true",
            "User-Agent": "OS-Learn-Password-Check/1.0",
          },
          signal: AbortSignal.timeout(5_000),
        },
      );
      if (!upstream.ok) {
        console.warn(
          "[PASSWORD_BREACH_CHECK] Upstream returned status",
          upstream.status,
        );
        res.status(502).json({ message: "Password breach check unavailable." });
        return;
      }

      res
        .status(200)
        .type("text/plain")
        .set("Cache-Control", "public, max-age=86400")
        .send(await upstream.text());
    } catch (error) {
      console.warn(
        "[PASSWORD_BREACH_CHECK] Upstream request failed:",
        error instanceof Error ? error.message : error,
      );
      res.status(503).json({ message: "Password breach check unavailable." });
    }
  });

  // Auth (protected) — /api/auth/me
  const authRouter = express.Router();
  for (const route of authRoutes()) {
    const handler = route.handler as express.RequestHandler;
    (authRouter as any)[route.method](route.path, authMiddleware, handler);
  }
  app.use("/api/auth", authRouter);

  // Users (protected) — /api/users/me
  const userRouter = express.Router();
  for (const route of userRoutes(users, onboardingEmails)) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware];
    if (route.method === "patch") {
      mw.push(validate(updateProfileSchema));
    }
    (userRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/users", userRouter);

  // Modules (public GET) — /api/modules
  const moduleRouter = express.Router();
  for (const route of moduleRoutes(modules)) {
    (moduleRouter as any)[route.method](route.path, route.handler);
  }
  app.use("/api/modules", moduleRouter);

  // Lessons (public GET) — /api/lessons
  const lessonRouter = express.Router();
  for (const route of lessonRoutes(lessons)) {
    (lessonRouter as any)[route.method](route.path, route.handler);
  }
  app.use("/api/lessons", lessonRouter);

  // Progress (protected) — /api/progress
  const progressRouter = express.Router();
  for (const route of progressRoutes(
    progress,
    certifications,
    badges,
    onboardingEmails,
  )) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware];
    if (route.method === "put") {
      mw.push(validateParams(lessonIdParamsSchema), validate(setProgressSchema));
    }
    (progressRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/progress", progressRouter);

  // Learner dashboard (protected) — /api/dashboard
  const dashboardRouter = express.Router();
  for (const route of dashboardRoutes(dashboard)) {
    const handler = route.handler as express.RequestHandler;
    (dashboardRouter as any)[route.method](route.path, authMiddleware, handler);
  }
  app.use("/api/dashboard", dashboardRouter);

  // Challenges (public GET, authenticated for user progress & attempts) — /api/challenges
  const challengeRouter = express.Router();
  for (const route of challengeRoutes(challenges, badges, onboardingEmails)) {
    const handler = route.handler as express.RequestHandler;
    const isAttempt = route.path.includes("/attempt");
    const isUserProgress = route.path === "/user/progress";
    const mw: express.RequestHandler[] = [];

    if (isAttempt) {
      mw.push(
        authMiddleware,
        validateParams(challengeIdParamsSchema),
        validate(submitChallengeSchema),
      );
    } else if (isUserProgress) {
      mw.push(authMiddleware);
    } else if (route.path === "/:id") {
      mw.push(validateParams(challengeIdParamsSchema));
    }
    (challengeRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/challenges", challengeRouter);

  // Certifications (authenticated, except public verify) — /api/certifications
  const certRouter = express.Router();
  for (const route of certificationRoutes(certifications, badges)) {
    const handler = route.handler as express.RequestHandler;
    const isPublicVerify = route.path.includes("/verify/");
    const mw: express.RequestHandler[] = [];
    if (isPublicVerify) {
      mw.push(validateParams(verifyCertificateParamsSchema));
    } else {
      mw.push(authMiddleware);
      if (route.method === "post") {
        mw.push(validate(createCertificationSchema));
      }
    }
    (certRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/certifications", certRouter);

  // Badges (public GET, authenticated for user badges and check-and-award) — /api/badges
  const badgeRouter = express.Router();
  for (const route of badgeRoutes(badges)) {
    const handler = route.handler as express.RequestHandler;
    const isUserRoute =
      route.path.includes("/user") || route.path.includes("/check-and-award");
    const mw: express.RequestHandler[] = [];
    if (route.path === "/check-and-award") {
      mw.push(authMiddleware, validate(checkAndAwardBadgesSchema));
    } else if (isUserRoute) {
      mw.push(authMiddleware);
    }
    (badgeRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/badges", badgeRouter);

  // Presence heartbeat (protected) — /api/presence/heartbeat
  const presenceRouter = express.Router();
  for (const route of presenceRoutes(presence)) {
    const handler = route.handler as express.RequestHandler;
    (presenceRouter as any)[route.method](route.path, authMiddleware, handler);
  }
  app.use("/api/presence", presenceRouter);

  // Privacy & cookie consent collection (public + optional bearer token) — /api/privacy/*
  const privacyRouter = express.Router();
  for (const route of privacyRoutes(cookieConsents, sharedVerifier)) {
    const handler = route.handler as express.RequestHandler;
    (privacyRouter as any)[route.method](
      route.path,
      validate(cookieConsentSchema),
      handler,
    );
  }
  app.use("/api/privacy", privacyRouter);

  // Admin operations console (protected + admin only) — /api/admin/*
  const adminRouter = express.Router();
  for (const route of adminRoutes(admin, {
    onRoleUpdated: (userId) => adminGuard.invalidateUser(userId),
    emailService,
    onboardingEmails,
    cookieConsents,
  })) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware, adminGuard.middleware];
    if (route.method === "get" && route.path === "/users") {
      mw.push(validateQuery(adminUsersQuerySchema));
    }
    if (route.method === "patch" && route.path.includes("/role")) {
      mw.push(
        validateParams(adminUserIdParamsSchema),
        validate(setUserRoleSchema),
      );
    }
    if (route.method === "post" && route.path === "/emails/test") {
      mw.push(validate(adminTestEmailSchema));
    }
    if (route.method === "post" && route.path === "/emails/send") {
      mw.push(validate(adminSendEmailSchema));
    }
    if (
      route.method === "post" &&
      (route.path.startsWith("/emails/welcome/") ||
        route.path.startsWith("/emails/progress/"))
    ) {
      mw.push(validateParams(adminUserIdParamsSchema));
    }
    (adminRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/admin", adminRouter);

  // Unknown routes return JSON instead of Express' default HTML 404 page.
  app.use((_req, res) => {
    res.status(404).json({ message: "Not found." });
  });

  // Final error handler — records the failure for the admin system log and
  // never leaks internals to the client.
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }

      const errWithStatus = err as { status?: unknown; statusCode?: unknown };
      const status =
        typeof errWithStatus.status === "number"
          ? errWithStatus.status
          : typeof errWithStatus.statusCode === "number"
            ? errWithStatus.statusCode
            : 500;
      const isServerError = status >= 500;

      const message = isServerError
        ? "Internal server error."
        : "The request could not be processed.";

      if (isServerError) {
        console.error("[API_ERROR]", err);
      }
      res.locals.errorMessage = isServerError
        ? err instanceof Error
          ? err.message
          : undefined
        : undefined;
      res.status(isServerError ? 500 : status).json({ message });
    },
  );

  return app;
}
