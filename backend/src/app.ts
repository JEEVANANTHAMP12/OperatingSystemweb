import express, { type Application, type Router } from "express";
import cors from "cors";

import { config } from "./config";
import { SupabaseService } from "./services/supabase.service";
import { ModulesService } from "./services/modules.service";
import { LessonsService } from "./services/lessons.service";
import { UsersService } from "./services/users.service";
import { ProgressService } from "./services/progress.service";
import { ChallengesService } from "./services/challenges.service";
import { CertificationsService } from "./services/certifications.service";
import { BadgesService } from "./services/badges.service";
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
} from "./schemas/challenges.schema";
import {
  createBadgeSchema,
} from "./schemas/challenges.schema";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { userRoutes } from "./routes/users";
import { moduleRoutes } from "./routes/modules";
import { lessonRoutes } from "./routes/lessons";
import { progressRoutes } from "./routes/progress";
import { challengeRoutes } from "./routes/challenges";
import { certificationRoutes } from "./routes/challenges";
import { badgeRoutes } from "./routes/badges";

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

  app.disable("x-powered-by");
  app.use(express.json());
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    }),
  );

  const supabase = new SupabaseService();
  const modules = new ModulesService();
  const lessons = new LessonsService();
  const users = new UsersService(supabase);
  const progress = new ProgressService(supabase, lessons);
  const challenges = new ChallengesService();
  const certifications = new CertificationsService();
  const badges = new BadgesService();

  // Load initial badges
  badges.loadInitialBadges();

  const authMiddleware = createAuthMiddleware({
    issuer: config.supabaseUrl
      ? `${config.supabaseUrl.replace(/\/$/, "")}/auth/v1`
      : null,
    secret: config.supabaseJwtSecret ?? undefined,
  });

  // Health (public) — /api/health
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
        // body validation would go here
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
    if (isUserRoute) {
      mw.push(authMiddleware);
    }
    (badgeRouter as any)[route.method](route.path, ...mw, handler);
  }
  app.use("/api/badges", badgeRouter);

  return app;
}
