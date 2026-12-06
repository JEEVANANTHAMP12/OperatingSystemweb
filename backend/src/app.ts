import express, { type Application, type Router } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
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
import { PresenceService } from "./services/presence.service";
import { AdminService } from "./services/admin.service";
import { RequestLogService } from "./services/request-log.service";
import { requestLogger } from "./middleware/request-log";
import { setUserRoleSchema } from "./schemas/admin.schema";
import { createAuthMiddleware } from "./middleware/auth";
import { adminMiddleware } from "./middleware/admin";
import { validate } from "./middleware/validate";
import {
  createModuleSchema,
  updateModuleSchema,
} from "./schemas/modules.schema";
import {
  createLessonSchema,
  updateLessonSchema,
} from "./schemas/lessons.schema";
import {
  setProgressSchema,
  updateProfileSchema,
} from "./schemas/progress.schema";
import {
  createChallengeSchema,
  updateChallengeSchema,
  submitChallengeSchema,
  createBadgeSchema,
  checkAndAwardBadgesSchema,
  createCertificationSchema,
} from "./schemas/challenges.schema";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { userRoutes } from "./routes/users";
import { moduleRoutes } from "./routes/modules";
import { lessonRoutes } from "./routes/lessons";
import { progressRoutes } from "./routes/progress";
import { dashboardRoutes } from "./routes/dashboard";
import { challengeRoutes } from "./routes/challenges";
import { certificationRoutes } from "./routes/challenges";
import { badgeRoutes } from "./routes/badges";
import { adminRoutes } from "./routes/admin";
import { presenceRoutes } from "./routes/presence";

type RouteDef = {
  method: "get" | "post" | "put" | "patch" | "delete";
  path: string;
  handler: express.RequestHandler;
};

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

export function createApp(): Application {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  if (process.env.NODE_ENV === "production") {
    app.use((req, res, next) => {
      if (req.headers["x-forwarded-proto"] !== "https") {
        const host = req.headers.host;
        if (host) {
          res.redirect(301, `https://${host}${req.originalUrl}`);
          return;
        }
      }
      next();
    });
  }

  if (config.rateLimit.enabled) {
    const rateLimitMessage = {
      message: "Too many requests, please try again shortly.",
    };
    app.use(
      "/api",
      rateLimit({
        windowMs: config.rateLimit.windowMs,
        limit: config.rateLimit.globalMax,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: rateLimitMessage,
      }),
    );
    app.use(
      "/api/auth",
      rateLimit({
        windowMs: config.rateLimit.windowMs,
        limit: config.rateLimit.authMax,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: rateLimitMessage,
      }),
    );
    app.use(
      ["/api/progress", "/api/users", "/api/admin"],
      rateLimit({
        windowMs: config.rateLimit.windowMs,
        limit: config.rateLimit.writeMax,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: rateLimitMessage,
      }),
    );
  }
  app.use(
    helmet({
      // The API only serves JSON; default helmet headers (HSTS, nosniff, frame
      // protection, etc.) are appropriate and add clickjacking/MIME protection.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(express.json({ limit: "256kb" }));
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    }),
  );

  const requestLogs = new RequestLogService();
  app.use(requestLogger(requestLogs));
  app.use((req, res, next) => {
    res.on("finish", () => {
      if (res.statusCode === 401 || res.statusCode === 403) {
        console.warn(
          `[SECURITY] ${res.statusCode} ${req.method} ${req.originalUrl} from ${req.ip}`,
        );
      }
    });
    next();
  });

  const supabase = new SupabaseService();
  const modules = new ModulesService();
  const lessons = new LessonsService();
  const users = new UsersService(supabase);
  const progress = new ProgressService(supabase, lessons);
  const dashboard = new DashboardService(supabase);
  const challenges = new ChallengesService();
  const certifications = new CertificationsService();
  const badges = new BadgesService();
  const presence = new PresenceService();
  const admin = new AdminService(
    supabase,
    presence,
    modules,
    lessons,
    requestLogs,
  );

  // Load initial badges
  badges.loadInitialBadges();

  // Prime the admin health snapshot in the background so the first dashboard
  // visit is instant.
  if (process.env.NODE_ENV !== "test") {
    admin.warm();
  }

  const authMiddleware = createAuthMiddleware({
    issuer: config.supabaseUrl
      ? `${config.supabaseUrl.replace(/\/$/, "")}/auth/v1`
      : null,
    secret: config.supabaseJwtSecret ?? undefined,
    onAuthenticated: (user) => {
      presence.touch(user);
    },
  });

  // Health (public) — /health and /api/health
  mountRoutes(app, "", healthRoutes(supabase));
  mountRoutes(app, "/api", healthRoutes(supabase));

  // Auth (protected) — /api/auth/me
  const authRouter = express.Router();
  for (const route of authRoutes()) {
    const handler = route.handler as express.RequestHandler;
    (authRouter as any)[route.method](route.path, authMiddleware, handler);
  }
  app.use("/api/auth", authRouter);

  // Users (protected) — /api/users/me
  const userRouter = express.Router();
  for (const route of userRoutes(users)) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware];
    if (route.method === "patch") {
      mw.push(validate(updateProfileSchema));
    }
    (userRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/users", userRouter);

  // Modules (public GET, admin mutations) — /api/modules
  const moduleRouter = express.Router();
  for (const route of moduleRoutes(modules)) {
    const isMutation = route.method !== "get";
    const mw: express.RequestHandler[] = [];
    if (isMutation) {
      mw.push(authMiddleware, adminMiddleware);
      if (route.method === "post") mw.push(validate(createModuleSchema));
      if (route.method === "patch") mw.push(validate(updateModuleSchema));
    }
    (moduleRouter as any)[route.method](route.path, ...mw, route.handler);
  }
  app.use("/api/modules", moduleRouter);

  // Lessons (public GET, admin mutations) — /api/lessons
  const lessonRouter = express.Router();
  for (const route of lessonRoutes(lessons)) {
    const isMutation = route.method !== "get";
    const mw: express.RequestHandler[] = [];
    if (isMutation) {
      mw.push(authMiddleware, adminMiddleware);
      if (route.method === "post") mw.push(validate(createLessonSchema));
      if (route.method === "patch") mw.push(validate(updateLessonSchema));
    }
    (lessonRouter as any)[route.method](route.path, ...mw, route.handler);
  }
  app.use("/api/lessons", lessonRouter);

  // Progress (protected) — /api/progress
  const progressRouter = express.Router();
  for (const route of progressRoutes(progress)) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware];
    if (route.method === "put") {
      mw.push(validate(setProgressSchema));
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

  // Challenges (public GET, authenticated for attempts, admin for mutations) — /api/challenges
  const challengeRouter = express.Router();
  for (const route of challengeRoutes(challenges, certifications)) {
    const handler = route.handler as express.RequestHandler;
    const isMutation = route.method !== "get";
    const isAttempt = route.path.includes("/attempt");
    const mw: express.RequestHandler[] = [];

    if (isAttempt) {
      mw.push(authMiddleware, validate(submitChallengeSchema));
    } else if (isMutation) {
      mw.push(authMiddleware, adminMiddleware);
      if (route.method === "post") mw.push(validate(createChallengeSchema));
      if (route.method === "put") mw.push(validate(updateChallengeSchema));
    }
    (challengeRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/challenges", challengeRouter);

  // Certifications (authenticated) — /api/certifications
  const certRouter = express.Router();
  for (const route of certificationRoutes(certifications)) {
    const handler = route.handler as express.RequestHandler;
    const isPublicVerify = route.path.includes("/verify/");
    const mw: express.RequestHandler[] = [];
    if (!isPublicVerify) {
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
    const isUserRoute = route.path.includes("/user") || route.path.includes("/check-and-award");
    const mw: express.RequestHandler[] = [];
    if (route.path === "/check-and-award") {
      mw.push(authMiddleware, validate(checkAndAwardBadgesSchema));
    } else if (isUserRoute) {
      mw.push(authMiddleware);
    }
    // Only admins may create badges; users may only check/award their own.
    if (route.method === "post" && route.path === "/") {
      mw.push(authMiddleware, adminMiddleware, validate(createBadgeSchema));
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

  // Admin operations console (protected + admin only) — /api/admin/*
  const adminRouter = express.Router();
  for (const route of adminRoutes(admin)) {
    const handler = route.handler as express.RequestHandler;
    const mw: express.RequestHandler[] = [authMiddleware, adminMiddleware];
    if (route.method === "patch" && route.path.includes("/role")) {
      mw.push(validate(setUserRoleSchema));
    }
    (adminRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/admin", adminRouter);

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
      res.locals.errorMessage = isServerError ? err instanceof Error ? err.message : undefined : undefined;
      res.status(isServerError ? 500 : status).json({ message });
    },
  );

  return app;
}
